import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { DeskStore } from '../../src/main/knowledge-desk/store'
import { DeskLearner } from '../../src/main/knowledge-desk/learn'
import { approxTokens, parseVerdicts } from '../../src/main/knowledge-desk/agent-step'

const T = new Date(2026, 10, 29, 12, 0, 0).getTime()
const items = [
  { site: 'n', title: 'Python freelance machine learning boom', snippet: 'x', url: 'https://n/1', fetchedAt: T },
  { site: 'n', title: 'Python freelance news', snippet: 'x', url: 'https://n/2', fetchedAt: T }
]
function mk(agent: { on?: boolean; budget?: number; ask: (p: string) => Promise<string> }) {
  const dir = mkdtempSync(join(tmpdir(), 'dagent-')); const store = new DeskStore(join(dir, 'desk'), () => T); const lines: string[] = []
  const l = new DeskLearner({ store, stateFile: join(dir, 'state.json'), people: () => ['p'], times: () => ['07:30'], items: () => items, interest: async () => ['python', 'freelance', 'machine', 'learning'], record: (e) => lines.push(e.title), now: () => T,
    agent: { on: () => agent.on ?? true, budget: () => agent.budget ?? 20_000, ask: agent.ask } })
  return { l, store, lines }
}

describe('the optional agent step of learning (B-05)', () => {
  it('off: zero calls, the rule results stay', async () => {
    const ask = vi.fn(async () => '[]'); const x = mk({ on: false, ask }); const r = await x.l.learnNow('p')
    expect(ask).not.toHaveBeenCalled(); expect(r).toMatchObject({ kept: 2, agent: 'off', tokens: 0 })
  })
  it('on: one call for all candidates; its reason is kept, a downgrade and a drop apply, tokens are counted', async () => {
    const ask = vi.fn(async () => '```json\n[{"i":0,"why":"Matches your freelance AI goal","kind":"news"},{"i":1,"kind":"drop"}]\n```'); const x = mk({ ask }); const r = await x.l.learnNow('p')
    expect(ask).toHaveBeenCalledTimes(1); expect(r).toMatchObject({ kept: 1, agent: 'used' }); expect(r.tokens).toBeGreaterThan(0)
    const kept = x.store.list('p', { limit: 10 }); expect(kept).toHaveLength(1); expect(kept[0]).toMatchObject({ kind: 'news', reason: 'Matches your freelance AI goal' })
  })
  it('invalid reply keeps the rule results', async () => {
    const x = mk({ ask: async () => 'sorry, I cannot' }); const r = await x.l.learnNow('p'); expect(r).toMatchObject({ kept: 2, agent: 'invalid' })
  })
  it('a failing agent never loses items', async () => {
    const x = mk({ ask: async () => { throw new Error('down') } }); expect(await x.l.learnNow('p')).toMatchObject({ kept: 2, agent: 'error' })
  })
  it('the daily budget stops the call, and what was spent today is remembered', async () => {
    const ask = vi.fn(async () => '[{"i":0,"why":"ok"}]'); const x = mk({ budget: 10, ask }); const r = await x.l.learnNow('p')
    expect(ask).not.toHaveBeenCalled(); expect(r).toMatchObject({ kept: 2, agent: 'budget' })
    const y = mk({ budget: 2_000, ask }); await y.l.learnNow('p'); const again = await y.l.learnNow('p')
    expect(y.l.tokensToday('p')).toBeGreaterThan(0); expect(again.tokens).toBeGreaterThan(0)
  })
  it('parses a reply with text around it and ignores bad rows', () => {
    expect(parseVerdicts('Here: [{"i":1,"why":"a","kind":"critical"},{"i":9},{"i":"x"}]', 3)).toEqual([{ i: 1, why: 'a', kind: 'critical' }])
    expect(parseVerdicts('nothing', 3)).toBeNull(); expect(approxTokens('abcd'.repeat(10))).toBe(10)
  })
})
