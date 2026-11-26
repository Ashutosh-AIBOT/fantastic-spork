import { AsyncLocalStorage } from 'node:async_hooks'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import type { MalwareFinding, MalwareFindingLevel, MalwareScanMode, MalwareScanReport } from '../../src/shared/laptop'
import { getDefaultIocFilePath } from './ioc-feeds'
import { classifyFindingCategory, isBenignAllowlisted } from './taxonomy'

const execFileAsync = promisify(execFile)

let heavyJobTail: Promise<unknown> = Promise.resolve()
const heavyJobContext = new AsyncLocalStorage<boolean>()

/** Global single-lane mutex (concurrency = 1, reentrant within the same async chain) so heavy scans never compete for RAM or disk I/O. */
export function runWithHeavyJobMutex<T>(fn: () => Promise<T>): Promise<T> {
  if (heavyJobContext.getStore()) return fn()
  const run = (): Promise<T> => heavyJobContext.run(true, fn)
  const next = heavyJobTail.then(run, run)
  heavyJobTail = next.catch(() => undefined)
  return next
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
  return { bin: 'nice', args: ['-n', '19', 'ionice', '-c', '3', cmd, ...args] }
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

function countByLevel(findings: readonly MalwareFinding[]): MalwareScanReport['counts'] {
  const counts = { critical: 0, high: 0, check: 0, login: 0, info: 0 }
  for (const f of findings) {
    if (f.level === 'CRITICAL') counts.critical++
    else if (f.level === 'HIGH') counts.high++
    else if (f.level === 'CHECK') counts.check++
    else if (f.level === 'LOGIN') counts.login++
    else counts.info++
  }
  return counts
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
    writeFileSync(join(dir, 'last-full-scan.json'), JSON.stringify({ at: atMs }, null, 2), { mode: 0o600 })
  } catch { /* ignore */ }
}

export async function runMalwareScan(options: ScanRunOptions): Promise<MalwareScanReport> {
  return runWithHeavyJobMutex(async () => {
    const started = Date.now()
    const memAvailableMiB = readMemAvailableMiB()

    if (isEmergencyOom(memAvailableMiB)) {
      return {
        at: started,
        mode: options.mode,
        durationMs: Date.now() - started,
        exitCode: 3,
        abortedReason: `Emergency OOM guard: MemAvailable is ${memAvailableMiB} MiB (< 512 MiB)`,
        memAvailableMiB,
        clamavRan: false,
        iocFileUsed: null,
        suppressedAllowlistCount: 0,
        findings: [],
        counts: { critical: 0, high: 0, check: 0, login: 0, info: 0 },
        toolsRun: []
      }
    }

    const scriptPath = resolvePolinriderScript()
    if (!existsSync(scriptPath)) {
      return {
        at: started,
        mode: options.mode,
        durationMs: Date.now() - started,
        exitCode: 3,
        abortedReason: `Scanner script not found: ${scriptPath}`,
        memAvailableMiB,
        clamavRan: false,
        iocFileUsed: null,
        suppressedAllowlistCount: 0,
        findings: [],
        counts: { critical: 0, high: 0, check: 0, login: 0, info: 0 },
        toolsRun: []
      }
    }
    const iocCandidate = options.iocFilePath ?? getDefaultIocFilePath()
    const iocFileUsed = existsSync(iocCandidate) ? iocCandidate : null
    const defaultTarget = options.mode === 'mini' ? join(homedir(), 'Downloads') : homedir()
    const target = options.targetPath?.trim() || defaultTarget

    const scriptArgs: string[] = []
    if (options.mode === 'mini') scriptArgs.push('--no-history')
    if (options.mode === 'full') scriptArgs.push('--full')
    if (iocFileUsed) scriptArgs.push('--ioc-file', iocFileUsed)
    if (options.mode !== 'full' || options.targetPath?.trim()) scriptArgs.push('--', target)

    const cmd = buildNiceIoniceCommand('bash', [scriptPath, ...scriptArgs])
    const timeoutMs = options.mode === 'mini' ? 180_000 : options.mode === 'targeted' ? 480_000 : 1_200_000
    const ctrl = new AbortController()
    let abortedReason: string | undefined

    const oomWatcher = setInterval(() => {
      const m = readMemAvailableMiB()
      if (isEmergencyOom(m)) {
        abortedReason = `Emergency OOM guard: MemAvailable dropped to ${m} MiB (< 512 MiB)`
        ctrl.abort()
      }
    }, 5000)

    let stdout = ''
    let exitCode = 0
    const toolsRun = ['scan-mac-linux.sh']

    try {
      const res = await execFileAsync(cmd.bin, cmd.args, { timeout: timeoutMs, maxBuffer: 8_000_000, signal: ctrl.signal })
      stdout = res.stdout
    } catch (e) {
      const err = e as { code?: number | string; stdout?: string; message?: string; killed?: boolean; signal?: string }
      stdout = typeof err.stdout === 'string' ? err.stdout : ''
      exitCode = typeof err.code === 'number' && !err.killed ? err.code : 3
      if (!abortedReason && exitCode > 2) {
        abortedReason = err.message ?? 'Scanner exited unexpectedly'
      }
    } finally {
      clearInterval(oomWatcher)
    }

    const parsed = parsePolinriderOutput(stdout, 'scan-mac-linux.sh')
    const findings = [...parsed.findings]
    let clamavRan = false

    if (options.mode === 'full' && !abortedReason) {
      const memNow = readMemAvailableMiB()
      if (isClamavAllowed(memNow)) {
        const clam = buildNiceIoniceCommand('clamscan', [
          '--recursive',
          '--infected',
          '--no-summary',
          '--max-filesize=25M',
          '--max-scansize=100M',
          target
        ])
        const clamCtrl = new AbortController()
        const clamOom = setInterval(() => {
          const m = readMemAvailableMiB()
          if (isEmergencyOom(m)) {
            abortedReason = `Emergency OOM guard: MemAvailable dropped to ${m} MiB (< 512 MiB)`
            clamCtrl.abort()
          }
        }, 5000)
        let clamOut = ''
        try {
          const clamRes = await execFileAsync(clam.bin, clam.args, {
            timeout: 600_000,
            maxBuffer: 4_000_000,
            signal: clamCtrl.signal
          })
          clamavRan = true
          toolsRun.push('clamscan')
          clamOut = clamRes.stdout
        } catch (e) {
          const err = e as { code?: number; stdout?: string }
          if (clamCtrl.signal.aborted) {
            exitCode = 3
          } else if ((err.code === 1 || err.code === 2) && typeof err.stdout === 'string') {
            clamavRan = true
            toolsRun.push('clamscan')
            clamOut = err.stdout
          }
        } finally {
          clearInterval(clamOom)
        }
        for (const line of clamOut.split('\n')) {
          if (line.includes(' FOUND')) {
            findings.push({
              id: `clamscan-${findings.length + 1}`,
              level: 'CRITICAL',
              categoryId: 'ransomware-wipers',
              categoryTitle: 'Ransomware, Wipers & Sabotage',
              tool: 'clamscan',
              path: line.split(':')[0]?.trim(),
              summary: line.trim()
            })
          }
        }
      } else {
        findings.push({
          id: 'clamscan-skipped-ram',
          level: 'INFO',
          categoryId: 'ransomware-wipers',
          categoryTitle: 'Ransomware, Wipers & Sabotage',
          tool: 'clamscan',
          summary: `Skipped clamscan: MemAvailable ${memNow ?? 'unknown'} MiB <= 1843 MiB (1.8 GiB guard)`
        })
      }
      if (!options.elevatedSudo) {
        findings.push({
          id: 'full-scan-sudo-guidance',
          level: 'INFO',
          categoryId: 'rootkits-kernel',
          categoryTitle: 'Rootkits & Kernel/Binary Tampering',
          tool: 'sudo-guidance',
          summary: `Root-owned paths scanned in user-space. For elevated rootkit/system scan run: sudo nice -n 19 ionice -c 3 bash ${scriptPath} --full`
        })
      }
      recordLastFullScanAt(started)
    }

    return {
      at: started,
      mode: options.mode,
      durationMs: Date.now() - started,
      exitCode,
      abortedReason,
      memAvailableMiB,
      clamavRan,
      iocFileUsed,
      suppressedAllowlistCount: parsed.suppressedAllowlistCount,
      findings,
      counts: countByLevel(findings),
      toolsRun
    }
  })
}
