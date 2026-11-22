import { describe, expect, it } from 'vitest'
import { AgentMemory, terms } from '../../../src/main/collections/agent-memory'

describe('agent memory', () => {
  it('drops filler words from a question', () => { expect(terms('What is the latest crime news in India today?')).toEqual(['crime', 'india']) })
  it('ranks the agents whose knowledge matches the question, best first, only among the ones asked about', () => {
    const m = new AgentMemory(':memory:')
    m.put('profile', 'p1', 'Profile Crime and safety. Murder, police, courts, theft.'); m.put('profile', 'p2', 'Profile Economy and wealth. Inflation, GDP, budget.'); m.put('profile', 'p3', 'Profile Culture. Cinema, music, sports.')
    expect(m.rank([{ scope: 'profile', id: 'p1' }, { scope: 'profile', id: 'p2' }, { scope: 'profile', id: 'p3' }], 'what crime and police news').map((r) => r.id)).toEqual(['p1'])
    expect(m.rank([{ scope: 'profile', id: 'p2' }, { scope: 'profile', id: 'p3' }], 'crime')).toEqual([]); expect(m.rank([{ scope: 'profile', id: 'p2' }], 'inflation prices').map((r) => r.id)).toEqual(['p2'])
  })
  it('a changed text replaces the old one in the search, the same text changes nothing', () => {
    const m = new AgentMemory(':memory:'); m.put('card', 'c', 'about cricket'); m.put('card', 'c', 'about cricket'); m.put('card', 'c', 'about football')
    expect(m.rank([{ scope: 'card', id: 'c' }], 'cricket')).toEqual([]); expect(m.rank([{ scope: 'card', id: 'c' }], 'football')).toHaveLength(1); expect(m.get('card', 'c')).toBe('about football')
  })
  it('keeps the counts day by day and every answer with its detail, newest first', () => {
    const m = new AgentMemory(':memory:'); m.stat('planet', 'earth', { cards: 5 }, '2026-11-20'); m.stat('planet', 'earth', { cards: 9 }, '2026-11-21'); m.stat('planet', 'earth', { cards: 10 }, '2026-11-21')
    expect(m.history('planet', 'earth')).toEqual([{ day: '2026-11-20', cards: 5 }, { day: '2026-11-21', cards: 10 }])
    const a = m.saveTrace('workspace', 'w', 'q1', 'a1', { steps: [1] }); const b = m.saveTrace('workspace', 'w', 'q2', 'a2', { steps: [2] })
    expect(m.traces('workspace', 'w').map((t) => t.question)).toEqual(['q2', 'q1']); expect(m.trace(a)?.detail).toEqual({ steps: [1] }); expect(m.trace(999)).toBeNull(); m.prune(1); expect(m.traces('workspace', 'w').map((t) => t.n)).toEqual([b])
  })
})
