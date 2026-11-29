import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildLayers, contextPreamble, HOUSE_STYLE, morningLayer, writeLayerFiles } from '../../src/main/laptop/context-layers'

const dir = (): string => mkdtempSync(join(tmpdir(), 'ctx-'))

describe('Xomni context layers and answer style', () => {
  it('the morning layer comes from today\'s report, and is empty when there is none', () => {
    const d = dir()
    expect(morningLayer('2026-11-29', d)).toBe('')
    writeFileSync(join(d, '2026-11-29.json'), JSON.stringify({ verdict: { headline: '11 finding(s) — approval needed', cleanupSummary: 'Cleanup: 5 items' }, requiresUserApproval: true }))
    const m = morningLayer('2026-11-29', d)
    expect(m).toContain('11 finding(s)'); expect(m).toContain('Cleanup: 5 items'); expect(m).toContain('approval')
  })
  it('the preamble starts with the answer style, then only the layers asked for, skipping empty ones', () => {
    const l = buildLayers({ brief: 'Life goal: protect my family', date: '2026-11-29', morningDir: dir() })
    const all = contextPreamble(l)
    expect(all.startsWith(HOUSE_STYLE)).toBe(true)
    expect(all).toContain('## Owner profile and goals'); expect(all).toContain('protect my family')
    expect(all).not.toContain('## Today') // no report for that day
    expect(contextPreamble(l, ['basic'])).not.toContain('Owner profile')
  })
  it('a long profile brief is clipped, and the layer files are written for agents that read files', () => {
    const l = buildLayers({ brief: 'x'.repeat(5000), date: '2026-11-29' })
    expect(l.goals.length).toBeLessThanOrEqual(1800)
    const d = dir(); writeLayerFiles(l, d)
    expect(readFileSync(join(d, 'basic.md'), 'utf8')).toContain('Xomni')
    expect(readFileSync(join(d, 'answer-style.md'), 'utf8')).toContain('How to answer')
  })
})
