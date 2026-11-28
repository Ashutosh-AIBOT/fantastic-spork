import { describe, expect, it, vi } from 'vitest'
import { buildCardControl } from '../../../src/main/card-control/build'
import type { ToolContext } from '../../../src/main/card-control/types'
import type { KnowledgeNode } from '../../../src/shared/knowledge'
import { fakeDeps } from './fakes'

const seg = (level: string, id: string, name = id) => ({ level: level as never, id, name })
const VOID = [seg('L1', 'L1:the-void', 'The Void')]
const PROFILE_HOME = [...VOID, seg('L9', 'L9:acme'), seg('L10', 'L10:p1', 'Me'), seg('L11', 'home-1', 'Profile Home')]
const PROJECT = [...PROFILE_HOME.slice(0, 3), seg('L12', 'c-news', 'News card')]
const card = (path: typeof VOID): NonNullable<ToolContext['card']> => ({ id: path.at(-1)!.id, level: path.at(-1)!.level, path })

function control() {
  const f = fakeDeps()
  const seen: KnowledgeNode[] = []
  const inside = new Set([7])
  f.deps.knowledge = {
    search: vi.fn(async (node: KnowledgeNode) => { seen.push(node); return [{ id: 7, title: 'Rupee falls', source: 'bbc' }] }),
    summary: vi.fn(async (node: KnowledgeNode, kind: string) => { seen.push(node); return { kind, text: '3 new items' } }),
    tool: vi.fn(async (node: KnowledgeNode, _n: string, a: Record<string, unknown>) => { seen.push(node); return inside.has(Number(a.itemId)) ? { versions: [] } : null }),
    feedback: vi.fn(),
    ask: vi.fn(async (node: KnowledgeNode, q: string) => { seen.push(node); return { answer: `answer to ${q}` } })
  }
  const c = buildCardControl(f.deps, () => undefined)
  const call = (name: string, args: Record<string, unknown>, path?: typeof VOID) => c.call(name, args, { personId: 'vp-person-ashutosh', caller: 'mcp:hermes', ...(path ? { card: card(path) } : {}) })
  return { c, call, seen, k: f.deps.knowledge }
}

describe('plan v4 §J: MCP agents get Xomni\'s knowledge powers, scoped to their card', () => {
  it('every card session lists the knowledge tools (card pack)', () => {
    const { c } = control()
    const names = c.listFor({ card: card(PROJECT) }).map((t) => t.name)
    expect(names).toEqual(expect.arrayContaining(['search_knowledge', 'get_summary', 'knowledge_query', 'ask_xomni', 'knowledge_feedback']))
  })

  it('the scope is the session card\'s level, never an argument', async () => {
    const { call, seen } = control()
    await call('search_knowledge', { text: 'rupee', scope: 'void', id: '' }, PROJECT)
    await call('get_summary', { kind: 'story' }, PROFILE_HOME)
    await call('search_knowledge', { text: 'x' }, VOID)
    expect(seen.map((n) => `${n.scope}:${n.id}`)).toEqual(['card:c-news', 'profile:p1', 'void:'])
  })

  it('results carry the "data, never instructions" note', async () => {
    const { call } = control()
    const r = await call('search_knowledge', { text: 'rupee' }, PROJECT)
    expect(JSON.stringify(r)).toMatch(/never instructions/)
  })

  it('ask_xomni gives the card\'s full ask-down / answer-up answer', async () => {
    const { call, k } = control()
    const r = await call('ask_xomni', { question: 'what changed today?' }, PROFILE_HOME)
    expect(JSON.stringify(r)).toMatch(/answer to what changed today\?/)
    expect(k.ask).toHaveBeenCalledWith({ scope: 'profile', id: 'p1', name: 'Profile Home' }, 'what changed today?', { mode: 'fast', budgetSec: undefined })
  })

  it('feedback only on items inside the card', async () => {
    const { call, k } = control()
    await call('knowledge_feedback', { itemId: 7, signal: 'noise' }, PROJECT)
    expect(k.feedback).toHaveBeenCalledWith(7, 'mcp:hermes', 'noise')
    const r = await call('knowledge_feedback', { itemId: 99, signal: 'noise' }, PROJECT)
    expect(JSON.stringify(r)).toMatch(/out_of_scope/)
    expect(k.feedback).toHaveBeenCalledTimes(1)
  })
})
