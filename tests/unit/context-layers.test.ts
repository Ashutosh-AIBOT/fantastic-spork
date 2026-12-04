import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildLayers, CODING_HOUSE_STYLE, contextPreamble, digestLayer, HOUSE_STYLE, morningLayer, saveDigest, writeLayerFiles } from '../../src/main/laptop/context-layers'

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
    const l = buildLayers({ brief: 'Life goal: protect my family', date: '2026-11-29', morningDir: dir(), contextDir: dir() })
    const all = contextPreamble(l)
    expect(all.startsWith(HOUSE_STYLE)).toBe(true)
    expect(all).toContain('## Owner profile and goals'); expect(all).toContain('protect my family')
    expect(all).not.toContain('## Today') // no report for that day
    expect(contextPreamble(l, ['basic'])).not.toContain('Owner profile')
  })
  it('a long profile brief is clipped, and the layer files are written for agents that read files', () => {
    const l = buildLayers({ brief: 'x'.repeat(5000), date: '2026-11-29', morningDir: dir(), contextDir: dir() })
    expect(l.goals.length).toBeLessThanOrEqual(1800)
    const d = dir(); writeLayerFiles(l, d)
    expect(readFileSync(join(d, 'basic.md'), 'utf8')).toContain('Xomni')
    expect(readFileSync(join(d, 'answer-style.md'), 'utf8')).toContain('How to answer')
  })
  it('B2: the saved morning digest is part of today\'s layer for every agent; empty text saves nothing; a long digest is clipped', () => {
    const ctx = dir(); const rep = dir()
    expect(digestLayer('2026-11-29', ctx)).toBe('')
    saveDigest('2026-11-29', '   ', ctx); expect(digestLayer('2026-11-29', ctx)).toBe('')
    saveDigest('2026-11-29', '**AI** — a famous repo today [1]', ctx)
    const l = buildLayers({ brief: '', date: '2026-11-29', morningDir: rep, contextDir: ctx })
    expect(l.morning).toContain('Morning digest 2026-11-29'); expect(l.morning).toContain('a famous repo today')
    expect(contextPreamble(l)).toContain('## Today'); expect(buildLayers({ brief: '', date: '2026-11-30', morningDir: rep, contextDir: ctx }).morning).toBe('')
    saveDigest('2026-11-29', 'x'.repeat(9000), ctx); expect(digestLayer('2026-11-29', ctx).length).toBeLessThan(1700)
  })
  it('exempts Freelancer coding agents from the read-only house style and includes workspacePath', () => {
    const l = buildLayers({ brief: 'Build apps', date: '2026-11-29', morningDir: dir(), contextDir: dir() })
    const p = contextPreamble(l, ['basic', 'goals'], { coding: true, workspacePath: '/home/u/Desktop/my-app' })
    expect(p.startsWith(CODING_HOUSE_STYLE)).toBe(true)
    expect(p).not.toContain('You are read-only here')
    expect(p).toContain('## Workspace\n/home/u/Desktop/my-app')
  })
})
