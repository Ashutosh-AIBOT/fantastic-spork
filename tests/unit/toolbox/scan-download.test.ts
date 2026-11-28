import { describe, expect, it } from 'vitest'
import { scanDownload } from '../../../src/main/toolbox/updater/scan'

const run = (findings: Array<Record<string, unknown>>, abortedReason?: string) => async () => ({ findings, abortedReason }) as never
describe('scanDownload', () => {
  it('a finding about a running process on this computer does not block the download', async () => {
    const r = await scanDownload('/q/x', run([{ level: 'HIGH', tool: 'procs', categoryTitle: 'Supply-Chain', summary: 'python is running packed inline code' }])); expect(r.obfuscation).toBe(false); expect(r.summary).toContain('1 about this computer')
  })
  it('example secrets in tests or docs do not block, but hidden code inside the folder does', async () => {
    expect((await scanDownload('/q/x', run([{ level: 'HIGH', tool: 'gitleaks', path: 'docs/a.md', summary: 's' }]))).obfuscation).toBe(false)
    const bad = await scanDownload('/q/x', run([{ level: 'CRITICAL', tool: 'yara', path: '/q/x/src/a.js', categoryTitle: 'Obfuscation', summary: 'eval(atob(...))' }])); expect(bad.obfuscation).toBe(true); expect(bad.summary).toContain('/q/x/src/a.js')
    expect((await scanDownload('/q/x', run([{ level: 'HIGH', tool: 'yara', path: 'src/b.js', categoryTitle: 'IOC', summary: 'indicator of c2' }]))).ioc).toBe(true)
  })
  it('a scan that did not finish blocks', async () => { expect((await scanDownload('/q/x', run([], 'timeout'))).obfuscation).toBe(true) })
})
