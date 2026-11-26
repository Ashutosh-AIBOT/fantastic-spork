import { describe, expect, it } from 'vitest'
import { runL2TargetedScan } from '../../../security-scanner/core/l2-targeted'

describe('Ticket 17: L2 Targeted Scan v2', () => {
  it('runs sub-steps independently and reports skipped reason when tools or root approval are missing', async () => {
    const rootkitOnly = await runL2TargetedScan({ steps: ['rootkit'] })
    expect(rootkitOnly.stepsRun).toEqual(['rootkit'])
    expect(rootkitOnly.skipped.some((s) => s.step === 'rootkit' && s.reason.startsWith('not installed:'))).toBe(true)

    const logsOnly = await runL2TargetedScan({ steps: ['logs'] })
    expect(logsOnly.stepsRun).toEqual(['logs'])
    expect(logsOnly.skipped[0]?.reason).toContain('not installed')
  })

  it('produces HIGH findings for a deleted-exe process and a socket to a listed IOC IP', async () => {
    const res = await runL2TargetedScan({
      steps: ['process', 'network'],
      readProcesses: () => [
        { pid: 4321, ppid: 1, comm: 'kworker-fake', exePath: '/tmp/.hidden/miner (deleted)', deletedExe: true },
        { pid: 100, ppid: 1, comm: 'systemd', exePath: '/usr/lib/systemd/systemd', deletedExe: false }
      ],
      readSockets: () => [
        { proto: 'tcp', localAddr: '192.168.1.10', remoteIp: '203.0.113.66', remotePort: 4444, pid: 4321, processName: 'kworker-fake' },
        { proto: 'tcp', localAddr: '192.168.1.10', remoteIp: '1.1.1.1', remotePort: 443, pid: 200, processName: 'curl' }
      ],
      iocIps: new Set(['203.0.113.66'])
    })

    expect(res.report.counts.high).toBe(2)
    expect(res.report.findings.some((f) => f.summary.includes('deleted executable'))).toBe(true)
    expect(res.report.findings.some((f) => f.summary.includes('203.0.113.66'))).toBe(true)
    expect(res.skipped.some((s) => s.step === 'process' && s.reason.includes('requires root approval'))).toBe(true)
  })
})
