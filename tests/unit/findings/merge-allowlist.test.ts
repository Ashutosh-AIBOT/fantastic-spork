import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { AllowlistStore, applyAllowlist, makeFinding, mergeFindings, parseClamav, parseYara, toMalwareFinding } from '../../../security-scanner/findings'

describe('merging duplicates', () => {
  it('ClamAV and YARA on the same file → one finding, two engines, worst severity', () => {
    const merged = mergeFindings([...parseClamav('/home/u/x.bin: Unix.Trojan.Mirai-1 FOUND').findings, ...parseYara('Mirai_Botnet [severity="critical"] /home/u/x.bin').findings, ...parseYara('Other /home/u/y.bin').findings])
    expect(merged).toHaveLength(2)
    expect(merged[0]).toMatchObject({ engines: ['clamav', 'yara'], severity: 'critical', target: { ref: '/home/u/x.bin' } })
    expect(toMalwareFinding(merged[0]!)).toMatchObject({ level: 'CRITICAL', tool: 'clamav + yara', path: '/home/u/x.bin' })
    expect(toMalwareFinding(merged[0]!).summary).toContain('confirmed by 2 engines')
  })
  it('different rules on the same package stay separate; the same rule from two tools merges', () => {
    const a = makeFinding({ tool: 'osv-scanner', ruleId: 'CVE-1', title: 't', category: 'supply-chain', severity: 'high', kind: 'package', ref: 'npm:a@1' })
    const b = makeFinding({ tool: 'trivy', ruleId: 'CVE-1', title: 't', category: 'supply-chain', severity: 'medium', kind: 'package', ref: 'npm:a@1' })
    const c = makeFinding({ tool: 'trivy', ruleId: 'CVE-2', title: 't', category: 'supply-chain', severity: 'low', kind: 'package', ref: 'npm:a@1' })
    const m = mergeFindings([a, b, c])
    expect(m.map((f) => [f.ruleId, f.engines.length, f.severity])).toEqual([['CVE-1', 2, 'high'], ['CVE-2', 1, 'low']])
    expect(m[0]!.id).toBe(a.id)
  })
})

describe('allowlist with reasons', () => {
  const file = makeFinding({ tool: 'polinrider', ruleId: 'polinrider:high', title: 'marker', category: 'ide-workspace', severity: 'high', kind: 'file', ref: '/repo/test.ts' })
  it('excuses a judged-safe file until its content changes', () => {
    const dir = mkdtempSync(join(tmpdir(), 'allow-'))
    try {
      let content = 'v1'
      const hashOf = (): string => `sha-of-${content}`
      const store = new AllowlistStore(dir)
      store.allow(file, 'our own detection test names the marker', 'ui', { hashOf })
      expect(applyAllowlist([file], store.list(), new Date(), hashOf)[0]).toMatchObject({ status: 'allowlisted', allowReason: 'our own detection test names the marker' })
      content = 'v2'
      expect(applyAllowlist([file], store.list(), new Date(), hashOf)[0]!.status).toBe('open')
      expect(() => store.allow(file, '   ', 'ui', { hashOf })).toThrow('reason')
      expect(store.remove(file.id)).toBe(true)
      expect(store.list()).toEqual([])
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })
  it('honours expiry, rule+target prefixes, and never lets an empty entry excuse everything', () => {
    const now = new Date('2026-11-26T12:00:00Z')
    expect(applyAllowlist([file], [{ findingId: file.id, reason: 'r', addedBy: 'ui', addedAt: '', expiresAt: '2026-11-01T00:00:00Z' }], now)[0]!.status).toBe('open')
    expect(applyAllowlist([file], [{ ruleId: 'polinrider:high', target: '/repo/*', reason: 'vendored repo', addedBy: 'ui', addedAt: '' }], now)[0]!.status).toBe('allowlisted')
    expect(applyAllowlist([file], [{ target: '/other/*', reason: 'x', addedBy: 'ui', addedAt: '' }], now)[0]!.status).toBe('open')
    expect(applyAllowlist([file], [{ reason: 'blanket', addedBy: 'ui', addedAt: '' }], now)[0]!.status).toBe('open')
    expect(applyAllowlist([file], [{ findingId: file.id, reason: '', addedBy: 'ui', addedAt: '' }], now)[0]!.status).toBe('open')
  })
})
