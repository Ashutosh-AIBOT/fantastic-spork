import { describe, expect, it } from 'vitest'
import { parseDefender } from '../../../security-scanner/findings'
import {
  buildDefenderCommand,
  parseAutorunscCsv,
  parseHayabusaCsv,
  parseHollowsHunterJson
} from '../../../security-scanner/platform/windows-pack'

describe('Ticket 21: Windows Scanner Pack (recorded sample outputs)', () => {
  it('builds Defender MpCmdRun commands and parses Defender threat JSON', () => {
    expect(buildDefenderCommand('mini')).toEqual({ bin: 'MpCmdRun.exe', args: ['-Scan', '-ScanType', '1'] })
    expect(buildDefenderCommand('full')).toEqual({ bin: 'MpCmdRun.exe', args: ['-Scan', '-ScanType', '2'] })
    expect(buildDefenderCommand('custom', 'C:\\Users\\test\\repo')).toEqual({
      bin: 'MpCmdRun.exe',
      args: ['-Scan', '-ScanType', '3', '-File', 'C:\\Users\\test\\repo']
    })

    const defRes = parseDefender(JSON.stringify([{ ThreatName: 'Trojan:Win32/EICAR', Resources: ['C:\\Temp\\eicar.com'] }]))
    expect(defRes.findings).toHaveLength(1)
    expect(defRes.findings[0]?.severity).toBe('high')
  })

  it('parses Sysinternals autorunsc CSV, Hayabusa CSV, and HollowsHunter JSON fixtures', () => {
    const autorunCsv = [
      'Entry,Signer,Image Path',
      '"UpdaterTask","(Not verified) Unknown","C:\\Users\\Public\\updater.exe"',
      '"OneDrive","(Verified) Microsoft Corporation","C:\\Program Files\\OneDrive\\OneDrive.exe"'
    ].join('\n')
    const autorunFindings = parseAutorunscCsv(autorunCsv)
    expect(autorunFindings).toHaveLength(1)
    expect(autorunFindings[0]?.title).toContain('UpdaterTask')

    const hayabusaCsv = [
      'Timestamp,Level,RuleTitle,Details',
      '2026-11-27T01:00:00Z,high,"Suspicious Encoded PowerShell","powershell -enc SQBFAFgA"'
    ].join('\n')
    const hayabusaFindings = parseHayabusaCsv(hayabusaCsv)
    expect(hayabusaFindings).toHaveLength(1)
    expect(hayabusaFindings[0]?.severity).toBe('high')

    const hhFindings = parseHollowsHunterJson(
      JSON.stringify({ scanned: { suspicious: [{ pid: 8812, name: 'svchost.exe', replaced: 1, implanted: 0, hdr_mod: 0 }] } })
    )
    expect(hhFindings).toHaveLength(1)
    expect(hhFindings[0]?.severity).toBe('high')
  })
})
