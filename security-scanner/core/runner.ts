import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import type { MalwareFinding, MalwareFindingLevel, MalwareScanMode, MalwareScanReport } from '../../src/shared/laptop'
import { buildLowPriorityCommand, governor } from './governor'
import { getDefaultIocFilePath } from './ioc-feeds'
import { classifyFindingCategory, isBenignAllowlisted } from './taxonomy'
import { realScanEnv, runScanV2, type ScanV2Env } from './scan-v2-app'
import { computeFileOrTreeHash, VendorLockStore } from '../vendor/pipeline'
import { atomicWriteFileSync } from '../../src/main/storage/atomic-write'

/** Global single-lane mutex (concurrency = 1, reentrant within the same async chain) so heavy scans never compete for RAM or disk I/O. */
export function runWithHeavyJobMutex<T>(fn: () => Promise<T>): Promise<T> {
  return governor.runHeavy('full', () => fn())
}

export function readMemAvailableMiB(meminfoPath = '/proc/meminfo'): number | null {
  try {
    const text = readFileSync(meminfoPath, 'utf8')
    const match = text.match(/^MemAvailable:\s+(\d+)\s+kB/m)
    return match ? Math.round(Number(match[1]) / 1024) : null
  } catch {
    return null
  }
}

export const isClamavAllowed = (memAvailableMiB: number | null): boolean =>
  memAvailableMiB !== null && memAvailableMiB > 1843

export const isEmergencyOom = (memAvailableMiB: number | null): boolean =>
  memAvailableMiB !== null && memAvailableMiB < 512

export function buildNiceIoniceCommand(cmd: string, args: string[]): { bin: string; args: string[] } {
  const res = buildLowPriorityCommand(cmd, args)
  return { bin: res.bin, args: res.args }
}

export function resolvePolinriderScript(): string {
  const candidates = [
    resolve(__dirname, '../modules/polinrider/scan-mac-linux.sh'),
    resolve(__dirname, '../../security-scanner/modules/polinrider/scan-mac-linux.sh'),
    join(process.cwd(), 'security-scanner', 'modules', 'polinrider', 'scan-mac-linux.sh'),
    join(process.cwd(), 'Cosmic-Browser', 'security-scanner', 'modules', 'polinrider', 'scan-mac-linux.sh')
  ]
  for (const c of candidates) {
    if (existsSync(c)) return c
  }
  return candidates[0]!
}

export function parsePolinriderOutput(
  stdout: string,
  tool = 'scan-mac-linux.sh'
): { findings: MalwareFinding[]; suppressedAllowlistCount: number } {
  const findings: MalwareFinding[] = []
  let suppressedAllowlistCount = 0
  let idx = 0

  for (const rawLine of stdout.split('\n')) {
    const line = rawLine.trim()
    const match = line.match(/^\[(HIGH|CHECK|LOGIN)\]\s+(.+)$/)
    if (!match) continue
    const tag = match[1] as 'HIGH' | 'CHECK' | 'LOGIN'
    const summary = match[2]!.trim()
    const pathMatch = summary.match(/(\/[^\s:;]+)/)
    const path = pathMatch?.[1]

    if (isBenignAllowlisted(summary, path)) {
      suppressedAllowlistCount++
      continue
    }

    const level: MalwareFindingLevel = tag === 'HIGH' ? 'HIGH' : tag === 'LOGIN' ? 'LOGIN' : 'CHECK'
    const cat = classifyFindingCategory(summary)
    findings.push({
      id: `${tool}-${++idx}`,
      level,
      categoryId: cat.id,
      categoryTitle: cat.title,
      tool,
      path,
      summary: summary.slice(0, 260)
    })
  }
  return { findings, suppressedAllowlistCount }
}

export interface ScanRunOptions {
  mode: MalwareScanMode
  targetPath?: string
  iocFilePath?: string
  elevatedSudo?: boolean
}

function recordLastFullScanAt(atMs: number): void {
  try {
    const dir = join(homedir(), '.cosmic', 'morning-reports')
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    atomicWriteFileSync(join(dir, 'last-full-scan.json'), JSON.stringify({ at: atMs }, null, 2), { mode: 0o600 })
  } catch { /* ignore */ }
}

const emptyReport = (mode: MalwareScanMode, started: number, memAvailableMiB: number | null, abortedReason: string): MalwareScanReport => ({
  at: started, mode, durationMs: Date.now() - started, exitCode: 3, abortedReason, memAvailableMiB, clamavRan: false, iocFileUsed: null,
  suppressedAllowlistCount: 0, findings: [], counts: { critical: 0, high: 0, check: 0, login: 0, info: 0 }, toolsRun: []
})

/**
 * Ticket 24: the bundled PolinRider script runs only while its SHA-256 matches security-scanner/vendor/lock.json.
 * A changed script (a worm editing it, a bad update) is refused and reported HIGH; a missing lock is a refusal too.
 */
export function verifyVendoredScanner(scriptPath: string, lockPath = resolve(dirname(scriptPath), '..', '..', 'vendor', 'lock.json')): { ok: true } | { ok: false; reason: string; finding: MalwareFinding } {
  const entry = new VendorLockStore(lockPath).load().entries['scan-mac-linux.sh']
  const fail = (reason: string): { ok: false; reason: string; finding: MalwareFinding } => ({
    ok: false, reason,
    finding: { id: 'vendor-integrity-scan-mac-linux', level: 'HIGH', categoryId: 'supply-chain-repos', categoryTitle: 'Supply chain & repos', tool: 'vendor-integrity', path: scriptPath, summary: reason }
  })
  if (!entry) return fail(`Refused to run the scanner: it is not pinned in ${lockPath}`)
  const actual = computeFileOrTreeHash(scriptPath)
  return actual === entry.sha256 ? { ok: true } : fail(`Refused to run a modified scanner: SHA-256 ${actual.slice(0, 12)} is not the pinned ${entry.sha256.slice(0, 12)}`)
}

/**
 * The one scan entry point of the app (IPC, agents, morning routine, workshop sync, sandbox).
 * Mini, L2 (targeted) and Full run as v2 on the shared finding format (security-scanner/core/scan-v2-app.ts):
 * every tool through its adapter, merged, allowlisted, and each missing tool reported with its install command.
 */
export async function runMalwareScan(options: ScanRunOptions, env?: ScanV2Env, lockPath?: string): Promise<MalwareScanReport> {
  return runWithHeavyJobMutex(async () => {
    const started = Date.now()
    const memAvailableMiB = readMemAvailableMiB()
    if (isEmergencyOom(memAvailableMiB)) return emptyReport(options.mode, started, memAvailableMiB, `Emergency OOM guard: MemAvailable is ${memAvailableMiB} MiB (< 512 MiB)`)
    const realEnv = env ?? (await realScanEnv())
    if (!existsSync(realEnv.polinrider)) return emptyReport(options.mode, started, memAvailableMiB, `Scanner script not found: ${realEnv.polinrider}`)
    const integrity = verifyVendoredScanner(realEnv.polinrider, lockPath)
    if (!integrity.ok) return { ...emptyReport(options.mode, started, memAvailableMiB, integrity.reason), findings: [integrity.finding], counts: { critical: 0, high: 1, check: 0, login: 0, info: 0 } }
    const report = await runScanV2(options.mode, options.targetPath, realEnv)
    const iocFile = options.iocFilePath ?? getDefaultIocFilePath()
    if (options.mode === 'full') recordLastFullScanAt(started)
    return { ...report, memAvailableMiB, iocFileUsed: existsSync(iocFile) ? iocFile : null }
  })
}
