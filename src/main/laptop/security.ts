import type { LaptopSecurityReport, SecurityPortInfo } from '../../shared/laptop'
import { out } from './health'
import { scanGitRepos } from './storage'

/** Parses `ss -tulpnH` output into structured open ports with network-exposure classification. */
export function parseSecurityPorts(text: string): SecurityPortInfo[] {
  const seen = new Map<string, SecurityPortInfo>()
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const cols = trimmed.split(/\s+/)
    const protocol = (cols[0] ?? 'tcp').toLowerCase()
    const localAddr = cols[4] ?? ''
    const portMatch = localAddr.match(/:(\d+)$/)
    if (!portMatch) continue
    const port = Number(portMatch[1])
    const bind = localAddr.slice(0, localAddr.lastIndexOf(':')) || '*'
    const procMatch = trimmed.match(/users:\(\("([^"]+)"/)
    const process = procMatch?.[1] ?? 'system'
    const exposed = bind === '0.0.0.0' || bind === '*' || bind === '[::]' || bind === '::'
    const key = `${protocol}:${bind}:${port}`
    if (!seen.has(key)) {
      seen.set(key, { protocol, bind, port, process, exposed })
    }
  }
  return [...seen.values()].sort((a, b) => a.port - b.port)
}

function parseFailedUnits(raw: string, scope: 'system' | 'user'): LaptopSecurityReport['failedServices'] {
  return raw
    .split('\n')
    .map((l) => l.trim().split(/\s+/)[0])
    .filter((u): u is string => Boolean(u))
    .map((unit) => ({ unit, scope }))
}

/** Reads open listening ports, firewall/SSH status, failed systemd units, and local Git repo states. */
export async function readSecurityReport(): Promise<LaptopSecurityReport> {
  const [ssRaw, ufwRaw, sshRaw, failedSysRaw, failedUserRaw, repos] = await Promise.all([
    out('ss', ['-tulpnH'], 3000),
    out('ufw', ['status'], 2500),
    out('systemctl', ['is-active', 'ssh'], 2000),
    out('systemctl', ['--failed', '--no-legend', '--plain'], 2500),
    out('systemctl', ['--user', '--failed', '--no-legend', '--plain'], 2500),
    scanGitRepos()
  ])

  const ports = parseSecurityPorts(ssRaw)
  const exposedCount = ports.filter((p) => p.exposed).length
  const localOnlyCount = ports.length - exposedCount
  const ufwLower = ufwRaw.toLowerCase()
  const firewall = {
    active: ufwLower.includes('status: active'),
    summary: ufwRaw.split('\n')[0]?.trim() || 'ufw not accessible (may require root or not installed)'
  }
  const sshStatus = sshRaw.trim() || 'inactive'
  const failedServices = [
    ...parseFailedUnits(failedSysRaw, 'system'),
    ...parseFailedUnits(failedUserRaw, 'user')
  ]

  const findings: LaptopSecurityReport['findings'] = []
  if (exposedCount > 0) {
    const list = ports.filter((p) => p.exposed).slice(0, 5).map((p) => `${p.port}/${p.process}`).join(', ')
    findings.push({ level: 'warn', text: `${exposedCount} port(s) bound to all interfaces (0.0.0.0/::): ${list}` })
  } else {
    findings.push({ level: 'ok', text: 'All detected listening ports are bound to localhost only.' })
  }
  if (!firewall.active) {
    findings.push({ level: 'warn', text: `Firewall check: ${firewall.summary}` })
  } else {
    findings.push({ level: 'ok', text: 'UFW firewall is active.' })
  }
  if (failedServices.length > 0) {
    findings.push({ level: 'warn', text: `${failedServices.length} failed service(s): ${failedServices.map((f) => f.unit).join(', ')}` })
  }
  const dirtyRepos = repos.filter((r) => r.dirtyCount > 0)
  if (dirtyRepos.length > 0) {
    findings.push({ level: 'ok', text: `${dirtyRepos.length} local Git repo(s) have uncommitted changes.` })
  }

  return {
    at: Date.now(),
    ports,
    exposedCount,
    localOnlyCount,
    firewall,
    sshStatus,
    failedServices,
    repos,
    findings
  }
}
