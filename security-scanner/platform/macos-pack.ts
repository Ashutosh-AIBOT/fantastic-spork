import { makeFinding, type Finding } from '../findings'
import type { SocketSnapshot } from '../core/l2-targeted'

export interface MacBuiltinStatus {
  xprotectVersion: string | null
  gatekeeperEnabled: boolean | null
  sipEnabled: boolean | null
  fileVaultOn: boolean | null
  firewallOn: boolean | null
}

export function parseMacBuiltins(inputs: {
  xprotectOut?: string | null
  spctlOut?: string | null
  csrutilOut?: string | null
  filevaultOut?: string | null
  firewallOut?: string | null
}): MacBuiltinStatus {
  const xpMatch = inputs.xprotectOut?.match(/XProtectPlistConfigData[\s\S]*?Version:\s*([^\s\n]+)/i)
  return {
    xprotectVersion: xpMatch?.[1] ?? null,
    gatekeeperEnabled: inputs.spctlOut ? /assessments enabled/i.test(inputs.spctlOut) : null,
    sipEnabled: inputs.csrutilOut ? /enabled/i.test(inputs.csrutilOut) : null,
    fileVaultOn: inputs.filevaultOut ? /FileVault is On/i.test(inputs.filevaultOut) : null,
    firewallOn: inputs.firewallOut ? /enabled|state\s*=\s*1/i.test(inputs.firewallOut) : null
  }
}

export function parseCodesignVerify(appPath: string, codesignStderr: string): Finding[] {
  const text = codesignStderr.trim()
  if (!text) return []
  const invalid = /invalid signature|modified|CSSMERR_TP_CERT_REVOKED/i.test(text)
  const unsigned = /code object is not signed at all|not signed/i.test(text)
  if (!invalid && !unsigned) return []
  return [
    makeFinding({
      tool: 'codesign',
      ruleId: invalid ? 'macos-codesign-tampered' : 'macos-codesign-unsigned',
      title: invalid ? `Invalid/tampered macOS code signature: ${appPath}` : `Unsigned macOS application: ${appPath}`,
      category: 'rootkits-kernel',
      severity: invalid ? 'high' : 'check',
      kind: 'file',
      ref: appPath,
      evidence: text.slice(0, 240)
    })
  ]
}

export function parseSfltoolBtm(output: string): Finding[] {
  const findings: Finding[] = []
  for (const raw of output.split('\n')) {
    const line = raw.trim()
    const match = line.match(/Name:\s*(.+?)\s*(?:\(|$)/)
    if (match && /Developer Identifier:\s*\(null\)/i.test(line)) {
      findings.push(
        makeFinding({
          tool: 'sfltool',
          ruleId: 'macos-btm-unidentified',
          title: `macOS background/login item without Developer ID: ${match[1]!.trim()}`,
          category: 'persistence-autoruns',
          severity: 'check',
          kind: 'unit',
          ref: match[1]!.trim(),
          evidence: line.slice(0, 200)
        })
      )
    }
  }
  return findings
}

export function parseLsofNetwork(output: string): SocketSnapshot[] {
  const sockets: SocketSnapshot[] = []
  for (const raw of output.split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('COMMAND')) continue
    const parts = line.split(/\s+/)
    if (parts.length < 9) continue
    const processName = parts[0]!
    const pid = Number(parts[1])
    const protoRaw = parts[7]?.toLowerCase() ?? 'tcp'
    const proto: 'tcp' | 'udp' = protoRaw.includes('udp') ? 'udp' : 'tcp'
    const nameField = parts.slice(8).join(' ')
    const arrow = nameField.match(/([^\s]+)->(\[?[^\s\]]+\]?):(\d+)/)
    if (arrow) {
      sockets.push({
        proto,
        localAddr: arrow[1]!,
        remoteIp: arrow[2]!.replace(/^\[|\]$/g, ''),
        remotePort: Number(arrow[3]),
        pid: Number.isFinite(pid) ? pid : undefined,
        processName
      })
    }
  }
  return sockets
}

export function tccFullDiskAccessNotice(): string {
  return 'Full Weekly Scan on macOS requires Full Disk Access (System Settings -> Privacy & Security -> Full Disk Access) to inspect protected user folders and Mail/Messages databases.'
}
