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

export function detectFirewallStatus(probes: {
  ufw: string
  firewalld: string
  nft: string
  iptables: string
}): { active: boolean; summary: string; backend: string } {
  const ufwLower = probes.ufw.toLowerCase()
  if (ufwLower.includes('status: active')) {
    return { active: true, backend: 'ufw', summary: probes.ufw.split('\n')[0]?.trim() || 'ufw active' }
  }
  if (probes.firewalld.trim().toLowerCase() === 'running') {
    return { active: true, backend: 'firewalld', summary: 'firewalld: running' }
  }
  const nftTrim = probes.nft.trim()
  if (nftTrim && (/\bchain\s+/i.test(nftTrim) || /\btable\s+/i.test(nftTrim))) {
    const tables = nftTrim.split('\n').filter((l) => l.trim().startsWith('table ')).length
    return { active: true, backend: 'nftables', summary: `nftables active (${tables || 1} table(s))` }
  }
  const iptLines = probes.iptables.split('\n').map((l) => l.trim()).filter(Boolean)
  const hasRestrictivePolicy = iptLines.some((l) => /^-P\s+(INPUT|FORWARD)\s+(DROP|REJECT)\b/.test(l))
  const hasRules = iptLines.some((l) => l.startsWith('-A '))
  if (hasRestrictivePolicy || hasRules) {
    return { active: true, backend: 'iptables', summary: `iptables active (${iptLines.length} rule(s))` }
  }
  return {
    active: false,
    backend: 'none',
    summary: probes.ufw.split('\n')[0]?.trim() || 'No active firewall detected (checked ufw, firewalld, nftables, iptables)'
  }
}

/** Reads open listening ports, firewall/SSH status, failed systemd units, and local Git repo states. */
export async function readSecurityReport(): Promise<LaptopSecurityReport> {
  const [ssRaw, ufwRaw, firewalldRaw, nftRaw, iptablesRaw, sshRaw, failedSysRaw, failedUserRaw, repos] = await Promise.all([
    out('ss', ['-tulpnH'], 3000),
    out('ufw', ['status'], 2500),
    out('firewall-cmd', ['--state'], 2500),
    out('nft', ['list', 'ruleset'], 2500),
    out('iptables', ['-S'], 2500),
    out('systemctl', ['is-active', 'ssh'], 2000),
    out('systemctl', ['--failed', '--no-legend', '--plain'], 2500),
    out('systemctl', ['--user', '--failed', '--no-legend', '--plain'], 2500),
    scanGitRepos()
  ])

  const ports = parseSecurityPorts(ssRaw)
  const exposedCount = ports.filter((p) => p.exposed).length
  const localOnlyCount = ports.length - exposedCount
  const fw = detectFirewallStatus({ ufw: ufwRaw, firewalld: firewalldRaw, nft: nftRaw, iptables: iptablesRaw })
  const firewall = { active: fw.active, summary: fw.summary }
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
    findings.push({ level: 'ok', text: `Firewall (${fw.backend}) is active: ${firewall.summary}` })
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
