import { execFile } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, readlinkSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { MalwareScanMode, MalwareScanReport } from '../../src/shared/laptop'
import type { HostInfo } from '../../src/shared/laptop-host'
import { parseLinuxFirmwarePosture } from '../platform/firmware-posture'
import { parseLsofNetwork, parseSfltoolBtm } from '../platform/macos-pack'
import { parseAutorunscCsv } from '../platform/windows-pack'
import type { Finding } from '../findings'
import { thisHost } from '../platform/detect'
import { toolById } from '../tools/registry'
import { locate, realEnv } from '../tools/detect'
import { runFullWeeklyScanV2, type FullLayerSpec } from './full-v2'
import { buildLowPriorityCommand } from './governor'
import { runL2TargetedScan, type ProcessSnapshot, type SocketSnapshot } from './l2-targeted'
import { runMiniScanV2 } from './mini-v2'

/** Everything the v2 scans need from the real computer. Tests pass a fake; the app uses realScanEnv(). */
export interface ScanV2Env {
  host: HostInfo
  home: string
  /** ~/.cosmic-security: state, allowlist, baselines, checkpoints, intel. */
  stateDir: string
  polinrider: string
  locate: (toolId: string) => string | null
  /** Runs a program with a fixed argument list at low priority. Never throws; a non-zero exit keeps its stdout. */
  run: (bin: string, args: string[], timeoutMs: number) => Promise<{ stdout: string; code: number }>
  readText: (path: string) => string | null
}

const MAX_FILES_PER_CALL = 400

export async function realScanEnv(): Promise<ScanV2Env> {
  const host = await thisHost()
  const env = realEnv(host.os)
  return {
    host,
    home: homedir(),
    stateDir: join(homedir(), '.cosmic-security'),
    polinrider: env.polinrider(),
    locate: (id) => { const def = toolById(id); return def ? locate(def, env) : null },
    run: (bin, args, timeoutMs) => new Promise((resolve) => {
      const cmd = buildLowPriorityCommand(bin, args, host.os === 'win32' ? 'win32' : host.os === 'darwin' ? 'darwin' : 'linux')
      execFile(cmd.bin, cmd.args, { timeout: timeoutMs, maxBuffer: 16_000_000, windowsHide: true }, (err, stdout) => {
        const code = err ? (typeof (err as { code?: unknown }).code === 'number' ? (err as { code: number }).code : 3) : 0
        resolve({ stdout: String(stdout ?? ''), code })
      })
    }),
    readText: (p) => { try { return readFileSync(p, 'utf8') } catch { return null } }
  }
}

/** The YARA rule file the scans use; YARA counts as missing until rules exist (Update threat feeds downloads them). */
export const yaraRulesPath = (env: ScanV2Env): string => join(env.stateDir, 'intel', 'yara', 'rules.yar')

/** Present = the program is found (and, for YARA, its rules too). Built-in checks are always present. */
export function isToolPresent(env: ScanV2Env, toolId: string): boolean {
  if (toolId === 'firmware-posture') return env.host.os === 'linux'
  if (toolId === 'yara') return env.locate('yara') !== null && existsSync(yaraRulesPath(env))
  if (toolId === 'scan-mac-linux.sh') return existsSync(env.polinrider)
  return env.locate(toolId) !== null
}

/** The extra IOC file lives in the scan's own state folder (`~/.cosmic-security/iocs` in the app). */
const iocFileOf = (env: ScanV2Env): string => join(env.stateDir, 'iocs', 'extra-iocs.txt')
const iocArgs = (env: ScanV2Env): string[] => { const p = iocFileOf(env); return existsSync(p) ? ['--ioc-file', p] : [] }

/** The PolinRider call: fixed flags, the bundled script never modified. */
export function polinriderArgs(env: ScanV2Env, mode: 'mini' | 'repo' | 'full', target: string): string[] {
  const flags = mode === 'mini' ? ['--no-history'] : mode === 'full' ? ['--full'] : []
  return [env.polinrider, ...flags, ...iocArgs(env), '--', target]
}

/** Mini: each tool on the changed files only (capped per call so the argument list stays small). */
export function miniExec(env: ScanV2Env): (toolId: string, targetDir: string, changed: readonly string[]) => Promise<string> {
  return async (toolId, targetDir, changed) => {
    const files = changed.slice(0, MAX_FILES_PER_CALL)
    const bin = env.locate(toolId)
    if (toolId === 'scan-mac-linux.sh') return (await env.run('bash', polinriderArgs(env, 'mini', targetDir), 180_000)).stdout
    if (!bin) return ''
    if (toolId === 'osv-scanner') return (await env.run(bin, ['--format', 'json', '-r', targetDir], 120_000)).stdout
    if (toolId === 'guarddog') return (await env.run(bin, ['npm', 'scan', targetDir, '--output-format', 'json'], 120_000)).stdout
    if (toolId === 'clamav') return (await env.run(bin, ['--infected', '--no-summary', '--max-filesize=25M', '--', ...files], 300_000)).stdout
    if (toolId === 'yara') return (await env.run(bin, ['-w', yaraRulesPath(env), '--', ...files], 300_000)).stdout
    return ''
  }
}

/** L2: rootkit tools, gitleaks and PolinRider with history; the argument list comes from l2-targeted plus fixed flags here. */
export function l2Exec(env: ScanV2Env): (toolId: string, args: string[]) => Promise<string> {
  return async (toolId, args) => {
    if (toolId === 'scan-mac-linux.sh') return (await env.run('bash', polinriderArgs(env, 'repo', args[0] ?? env.home), 480_000)).stdout
    const bin = env.locate(toolId)
    if (!bin) return ''
    if (toolId === 'gitleaks') return (await env.run(bin, [...args, '--no-banner', '--report-format', 'json', '--report-path', '-'], 480_000)).stdout
    return (await env.run(bin, args, 480_000)).stdout
  }
}

/** Linux processes from /proc: exe path and whether the binary was deleted after start (a common sign of fileless malware). */
export function readLinuxProcesses(procRoot = '/proc'): ProcessSnapshot[] {
  const out: ProcessSnapshot[] = []
  let ids: string[] = []
  try { ids = readdirSync(procRoot).filter((d) => /^\d+$/.test(d)) } catch { return out }
  for (const id of ids) {
    try {
      const exe = readlinkSync(join(procRoot, id, 'exe'))
      const stat = readFileSync(join(procRoot, id, 'stat'), 'utf8')
      const comm = /\(([^)]*)\)/.exec(stat)?.[1] ?? '?'
      const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1] ?? 0)
      out.push({ pid: Number(id), ppid, comm, exePath: exe, deletedExe: exe.endsWith(' (deleted)') })
    } catch { /* other users' processes are not readable without root: skipped */ }
  }
  return out
}

/** Established TCP/UDP sockets from `ss -tunpH` output. */
export function parseSsSockets(text: string): SocketSnapshot[] {
  const out: SocketSnapshot[] = []
  for (const line of text.split('\n')) {
    const cols = line.trim().split(/\s+/)
    if (cols.length < 6) continue
    const peer = cols[5]!
    const m = /^\[?([0-9a-fA-F:.]+?)\]?:(\d+|\*)$/.exec(peer)
    if (!m) continue
    const pm = /users:\(\("([^"]+)",pid=(\d+)/.exec(line)
    out.push({ proto: cols[0] === 'udp' ? 'udp' : 'tcp', localAddr: cols[4]!, remoteIp: m[1]!, remotePort: Number(m[2]) || 0, pid: pm ? Number(pm[2]) : undefined, processName: pm?.[1] })
  }
  return out
}

/** IPv4 addresses listed in the IOC file (ThreatFox/Feodo/URLhaus merged). */
export function readIocIps(text: string | null): Set<string> {
  const ips = new Set<string>()
  for (const m of (text ?? '').matchAll(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/g)) ips.add(m[1]!)
  return ips
}

/** Live sockets for L2 on this OS: `ss` on Linux, `lsof` on macOS (Windows: none yet, reported as skipped by the step). */
export async function readSocketsFor(env: ScanV2Env): Promise<SocketSnapshot[]> {
  if (env.host.os === 'darwin') return parseLsofNetwork((await env.run('lsof', ['-i', '-n', '-P'], 30_000)).stdout)
  if (env.host.os === 'linux' && env.locate('ss') !== null) return parseSsSockets((await env.run('ss', ['-tunpH'], 20_000)).stdout)
  return []
}

/** OS-pack findings for an L2 step: macOS background items (sfltool), Windows autostarts (autorunsc). */
export function osPackFindings(env: ScanV2Env): (step: string) => Promise<Finding[]> {
  return async (step) => {
    if (step !== 'rootkit') return []
    if (env.host.os === 'darwin') return parseSfltoolBtm((await env.run('sfltool', ['dumpbtm'], 60_000)).stdout)
    const autoruns = env.host.os === 'win32' ? env.locate('autoruns') : null
    if (autoruns) return parseAutorunscCsv((await env.run(autoruns, ['-accepteula', '-nobanner', '-a', '*', '-c', '-h', '-s'], 300_000)).stdout)
    return []
  }
}

/** Full: one call per layer, each with fixed arguments. */
export function fullExecLayer(env: ScanV2Env): (layer: FullLayerSpec) => Promise<{ stdout: string; passed?: boolean }> {
  return async (layer) => {
    const bin = env.locate(layer.toolId)
    switch (layer.toolId) {
      case 'scan-mac-linux.sh': { const r = await env.run('bash', polinriderArgs(env, 'full', env.home), 1_800_000); return { stdout: r.stdout, passed: r.code <= 2 } }
      case 'clamav': { const r = await env.run(bin!, ['--recursive', '--infected', '--no-summary', '--max-filesize=25M', '--max-scansize=100M', `--exclude-dir=${join(env.stateDir, 'quarantine')}`, env.home], 7_200_000); return { stdout: r.stdout, passed: r.code <= 1 } }
      case 'yara': { const r = await env.run(bin!, ['-r', '-w', yaraRulesPath(env), env.home], 3_600_000); return { stdout: r.stdout, passed: r.code === 0 } }
      case 'pacman -Qkk': { const r = await env.run('pacman', ['-Qkk'], 1_800_000); return { stdout: r.stdout, passed: true } }
      case 'gitleaks': { const r = await env.run(bin!, ['detect', '--no-banner', '--source', join(env.home, 'Desktop'), '--no-git', '--report-format', 'json', '--report-path', '-'], 1_800_000); return { stdout: r.stdout, passed: true } }
      case 'lynis': { const r = await env.run(bin!, ['audit', 'system', '--quick', '--no-colors'], 1_800_000); return { stdout: r.stdout, passed: r.code === 0 } }
      case 'firmware-posture': {
        const fw = env.locate('fwupdmgr')
        const posture = parseLinuxFirmwarePosture({
          fwupdmgrSecurityJson: fw ? (await env.run(fw, ['security', '--json'], 60_000)).stdout || null : null,
          sbState: env.locate('mokutil') ? (await env.run('mokutil', ['--sb-state'], 20_000)).stdout : null,
          taintRaw: env.readText('/proc/sys/kernel/tainted'),
          lockdownRaw: env.readText('/sys/kernel/security/lockdown')
        })
        return { stdout: '', passed: posture.passedForConfidence }
      }
      default: return { stdout: '', passed: false }
    }
  }
}

/** The one scan entry point of the app: Mini, L2 (targeted) and Full v2 on the shared finding format. */
export async function runScanV2(mode: MalwareScanMode, targetPath: string | undefined, env: ScanV2Env): Promise<MalwareScanReport> {
  const present = (id: string): boolean => isToolPresent(env, id)
  const allowlistDir = join(env.stateDir, 'allowlist')
  if (mode === 'mini') {
    const target = targetPath?.trim() || join(env.home, 'Downloads')
    const r = await runMiniScanV2({
      targetDir: target, statDbPath: join(env.stateDir, 'state', 'mini-stat.json'), allowlistPath: join(allowlistDir, 'allowlist.json'),
      baselinePath: join(env.stateDir, 'state', 'baseline.json'), host: env.host, isInstalled: present, execTool: miniExec(env),
      quarantineOnHigh: existsSync(join(target, '.git'))
    })
    return { ...r.report, skipped: r.skippedTools.map((s) => ({ tool: s.toolId, reason: s.reason })), changedFiles: r.changedFilesCount, totalFiles: r.totalFiles, quarantinedMarkerPath: r.quarantinedMarkerPath }
  }
  if (mode === 'targeted') {
    const r = await runL2TargetedScan({
      targetPath: targetPath?.trim() || undefined, allowlistDir, host: env.host, isInstalled: present, execTool: l2Exec(env),
      readProcesses: () => (env.host.os === 'linux' ? readLinuxProcesses() : []),
      readSockets: () => readSocketsFor(env),
      extraFindings: osPackFindings(env),
      iocIps: readIocIps(env.readText(iocFileOf(env)))
    })
    return { ...r.report, skipped: r.skipped.map((s) => ({ tool: s.tool ?? s.step, reason: s.reason })) }
  }
  const r = await runFullWeeklyScanV2({
    checkpointPath: join(env.stateDir, 'state', 'full-checkpoint.json'), allowlistDir, host: env.host, isInstalled: present, execLayer: fullExecLayer(env)
  })
  return {
    ...r.report,
    skipped: r.coverage.skippedSteps.map((s) => ({ tool: s.toolId, reason: s.reason })),
    confidence: { score: r.confidence.score, summary: r.confidence.summary, notChecked: r.confidence.notChecked, raise: r.confidence.raiseSuggestions }
  }
}
