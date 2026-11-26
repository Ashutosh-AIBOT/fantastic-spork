import { describe, expect, it } from 'vitest'
import {
  parseLinuxFirmwarePosture,
  parseMacOsFirmwarePosture,
  parseWindowsFirmwarePosture
} from '../../../security-scanner/platform/firmware-posture'

describe('Ticket 20: Firmware, Boot & Kernel Posture', () => {
  it('parses Linux, Windows, and macOS posture fixtures and returns unknown with fix hints when missing', () => {
    const linuxOk = parseLinuxFirmwarePosture({
      fwupdmgrSecurityJson: JSON.stringify({ HostSecurityId: 'HSI:2', HostSecurityAttributes: [] }),
      sbState: 'SecureBoot enabled',
      taintRaw: '0',
      lockdownRaw: 'none [integrity] confidentiality'
    })
    expect(linuxOk.hsiLevel).toBe('HSI:2')
    expect(linuxOk.passedForConfidence).toBe(true)
    expect(linuxOk.items.every((i) => i.status === 'pass')).toBe(true)

    const linuxMissing = parseLinuxFirmwarePosture({})
    expect(linuxMissing.items.find((i) => i.id === 'fwupd-hsi')?.status).toBe('unknown')
    expect(linuxMissing.items.find((i) => i.id === 'fwupd-hsi')?.fixHint).toContain('fwupd')

    const win = parseWindowsFirmwarePosture({
      secureBootOut: 'True',
      deviceGuardOut: 'VirtualizationBasedSecurityStatus : 2',
      bitLockerOut: 'Protection Status: Protection On'
    })
    expect(win.passedForConfidence).toBe(true)
    expect(win.items.every((i) => i.status === 'pass')).toBe(true)

    const mac = parseMacOsFirmwarePosture({
      csrutilOut: 'System Integrity Protection status: enabled.',
      spctlOut: 'assessments enabled',
      filevaultOut: 'FileVault is On.'
    })
    expect(mac.passedForConfidence).toBe(true)
    expect(mac.items.every((i) => i.status === 'pass')).toBe(true)
  })
})
