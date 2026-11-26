import { cpus, hostname, loadavg, totalmem, uptime } from 'node:os'
import type { HealthSnapshot, LaptopSecurityReport, SecurityPortInfo } from '../../../shared/laptop'
import { findNotes, parseDf, parsePs } from '../health'
import { cpuPctFromCounters, type Run } from './common'

/** `vm_stat`: memory really available = free + inactive + speculative pages. */
export function parseVmStat(text: string, total: number): { used: number } {
  const page = Number(/page size of (\d+) bytes/.exec(text)?.[1] ?? 4096)
  const pages = (label: string): number => Number(new RegExp(`Pages ${label}:\\s+(\\d+)`).exec(text)?.[1] ?? 0)
  const available = (pages('free') + pages('inactive') + pages('speculative')) * page
  return { used: Math.max(0, total - available) }
}

/** `sysctl vm.swapusage` → bytes. */
export function parseSwap(text: string): { total: number; used: number } {
  const mb = (k: string): number => Number(new RegExp(`${k} = ([\\d.]+)M`).exec(text)?.[1] ?? 0) * 1048576
  return { total: mb('total'), used: mb('used') }
}

/** `pmset -g batt` → battery, or null on a desktop Mac. */
export function parsePmset(text: string): HealthSnapshot['battery'] {
  const m = /(\d+)%;\s*([^;]+);/.exec(text)
  return m ? { pct: Number(m[1]), status: m[2]!.trim().replace(/^\w/, (c) => c.toUpperCase()) } : null
}

/** `lsof -nP -iTCP -sTCP:LISTEN` → listening sockets, exposed when bound to every interface. */
export function parseLsofListen(text: string): SecurityPortInfo[] {
  const seen = new Map<string, SecurityPortInfo>()
  for (const line of text.split('\n').slice(1)) {
    const cols = line.trim().split(/\s+/)
    const addr = cols.find((c) => /:\d+$/.test(c))
    if (!cols[0] || !addr) continue
    const port = Number(addr.slice(addr.lastIndexOf(':') + 1))
    const bind = addr.slice(0, addr.lastIndexOf(':'))
    const key = `${bind}:${port}`
    if (!seen.has(key)) seen.set(key, { protocol: 'tcp', bind, port, process: cols[0].replace(/\\x20/g, ' '), exposed: bind === '*' || bind === '0.0.0.0' || bind === '[::]' })
  }
  return [...seen.values()].sort((a, b) => a.port - b.port)
}

/** A live reading of a Mac, in the same shape as on Linux. */
export async function readHealthDarwin(run: Run): Promise<HealthSnapshot> {
  const [df, ps, vm, swap, batt, lsof] = await Promise.all([
    run('df', ['-kP']), run('ps', ['-Aceo', 'pid,pcpu,pmem,comm', '-r']), run('vm_stat', []), run('sysctl', ['vm.swapusage']), run('pmset', ['-g', 'batt']), run('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN'])
  ])
  const total = totalmem(); const sw = parseSwap(swap); const l = loadavg()
  const base: Omit<HealthSnapshot, 'notes'> = {
    at: Date.now(), host: hostname(), uptimeSec: Math.round(uptime()), cores: cpus().length, load: [l[0] ?? 0, l[1] ?? 0, l[2] ?? 0], cpuPct: cpuPctFromCounters(),
    memTotal: total, memUsed: parseVmStat(vm, total).used, swapTotal: sw.total, swapUsed: sw.used,
    disks: parseDf(df).filter((d) => !d.mount.startsWith('/System/Volumes/') || d.mount === '/System/Volumes/Data'),
    temps: [], battery: parsePmset(batt), gpu: null, top: parsePs(ps).slice(0, 8),
    ports: parseLsofListen(lsof).map((p) => ({ port: p.port, process: p.process })).slice(0, 40), failed: [], containers: [], tools: []
  }
  return { ...base, notes: findNotes(base) }
}

/** Security posture of a Mac: firewall, FileVault, SIP, Gatekeeper and listening ports. */
export async function readSecurityDarwin(run: Run, repos: () => Promise<LaptopSecurityReport['repos']>): Promise<LaptopSecurityReport> {
  const [fw, fv, sip, gk, lsof, repoList] = await Promise.all([
    run('/usr/libexec/ApplicationFirewall/socketfilterfw', ['--getglobalstate']), run('fdesetup', ['status']), run('csrutil', ['status']), run('spctl', ['--status']),
    run('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN']), repos()
  ])
  return darwinSecurityReport({ fw, fv, sip, gk, lsof }, repoList)
}

export function darwinSecurityReport(o: { fw: string; fv: string; sip: string; gk: string; lsof: string }, repos: LaptopSecurityReport['repos']): LaptopSecurityReport {
  const ports = parseLsofListen(o.lsof)
  const exposed = ports.filter((p) => p.exposed)
  const fwOn = /enabled|State = [12]/i.test(o.fw)
  const findings: LaptopSecurityReport['findings'] = []
  const check = (ok: boolean, known: boolean, good: string, bad: string): void => { if (known) findings.push(ok ? { level: 'ok', text: good } : { level: 'bad', text: bad }) }
  check(fwOn, !!o.fw.trim(), 'macOS firewall is on.', 'macOS firewall is off — turn it on in System Settings → Network → Firewall.')
  check(/FileVault is On/i.test(o.fv), !!o.fv.trim(), 'FileVault disk encryption is on.', 'FileVault is off: a stolen Mac can be read.')
  check(/enabled/i.test(o.sip), !!o.sip.trim(), 'System Integrity Protection is on.', 'System Integrity Protection is OFF — malware can change system files.')
  check(/assessments enabled/i.test(o.gk), !!o.gk.trim(), 'Gatekeeper is on.', 'Gatekeeper is off: unsigned apps run without a warning.')
  findings.push(exposed.length ? { level: 'warn', text: `${exposed.length} port(s) open to the network: ${exposed.slice(0, 5).map((p) => `${p.port}/${p.process}`).join(', ')}` } : { level: 'ok', text: 'All listening ports are local only.' })
  const dirty = repos.filter((r) => r.dirtyCount > 0)
  if (dirty.length) findings.push({ level: 'warn', text: `${dirty.length} repo(s) have uncommitted changes.` })
  return {
    at: Date.now(), ports, exposedCount: exposed.length, localOnlyCount: ports.length - exposed.length,
    firewall: { active: fwOn, summary: o.fw.trim() || 'unknown (socketfilterfw not readable)' },
    sshStatus: ports.some((p) => p.port === 22) ? 'active' : 'inactive', failedServices: [], repos, findings
  }
}
