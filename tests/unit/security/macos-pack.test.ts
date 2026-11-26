import { describe, expect, it } from 'vitest'
import {
  parseCodesignVerify,
  parseLsofNetwork,
  parseMacBuiltins,
  parseSfltoolBtm,
  tccFullDiskAccessNotice
} from '../../../security-scanner/platform/macos-pack'

describe('Ticket 22: macOS Scanner Pack (recorded sample outputs)', () => {
  it('parses XProtect, Gatekeeper, SIP, FileVault, and Firewall outputs', () => {
    const builtins = parseMacBuiltins({
      xprotectOut: 'XProtectPlistConfigData:\n  Version: 5279\n',
      spctlOut: 'assessments enabled',
      csrutilOut: 'System Integrity Protection status: enabled.',
      filevaultOut: 'FileVault is On.',
      firewallOut: 'Firewall is enabled. (State = 1)'
    })
    expect(builtins).toEqual({
      xprotectVersion: '5279',
      gatekeeperEnabled: true,
      sipEnabled: true,
      fileVaultOn: true,
      firewallOn: true
    })
    expect(tccFullDiskAccessNotice()).toContain('Full Disk Access')
  })

  it('parses codesign tampering, sfltool BTM items, and lsof -i -nP sockets', () => {
    const codesign = parseCodesignVerify('/Applications/Bad.app', '/Applications/Bad.app: invalid signature (code or signature have been modified)')
    expect(codesign).toHaveLength(1)
    expect(codesign[0]?.severity).toBe('high')

    const btm = parseSfltoolBtm('Name: EvilHelper (Developer Identifier: (null))')
    expect(btm).toHaveLength(1)
    expect(btm[0]?.severity).toBe('check')

    const sockets = parseLsofNetwork([
      'COMMAND   PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME',
      'curl     1234 user    5u  IPv4 0x1234      0t0  TCP 192.168.1.5:51234->198.51.100.88:443 (ESTABLISHED)'
    ].join('\n'))
    expect(sockets).toEqual([
      {
        proto: 'tcp',
        localAddr: '192.168.1.5:51234',
        remoteIp: '198.51.100.88',
        remotePort: 443,
        pid: 1234,
        processName: 'curl'
      }
    ])
  })
})
