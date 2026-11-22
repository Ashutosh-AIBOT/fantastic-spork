import { describe, expect, it } from 'vitest'
import { createAgentHub, pickRelevant, type HubCard } from '../../../src/main/collections/agent-hub'

const cards: HubCard[] = [
  { id: 'c1', name: 'Crime and safety · News', profileId: 'p-crime', companyId: 'w-in' }, { id: 'c2', name: 'Crime and safety · Numbers', profileId: 'p-crime', companyId: 'w-in' },
  { id: 'c3', name: 'Economy · News', profileId: 'p-eco', companyId: 'w-in' }, { id: 'c4', name: 'Economy · Numbers', profileId: 'p-eco', companyId: 'w-in' },
  { id: 'c5', name: 'Other', profileId: 'p-x', companyId: 'w-other' }
]
const names = (m: Record<string, string>) => async () => new Map(Object.entries(m))
const base = (over: Partial<Parameters<typeof createAgentHub>[0]> = {}) => createAgentHub({
  cards: async () => cards, profileNames: names({ 'p-crime': 'Crime and safety', 'p-eco': 'Economy and wealth', 'p-x': 'X' }), workspaceNames: names({ 'w-in': 'India', 'w-other': 'Other' }),
  askCard: async (id, m) => ({ ok: true as const, value: `${id} says about "${m}"` }), ...over
})

describe('agent hub', () => {
  it('picks the items the question is about first, then the rest, at most max', () => {
    expect(pickRelevant(['Economy', 'Crime and safety', 'Health'], (x) => x, 'what crime happened', 2)).toEqual(['Crime and safety', 'Economy'])
    expect(pickRelevant(['a', 'b', 'c'], (x) => x, 'nothing matches', 2)).toEqual(['a', 'b'])
  })
  it('a card agent answers by itself; a card that does not exist is an error', async () => {
    const hub = base(); const r = await hub.ask({ scope: 'card', id: 'c1', message: 'hello' })
    expect(r).toMatchObject({ ok: true, value: { answer: 'c1 says about "hello"', ai: false } }); expect(await hub.ask({ scope: 'card', id: 'nope', message: 'x' })).toMatchObject({ ok: false })
  })
  it('a profile agent asks the cards of its profile only and joins their replies when there is no AI', async () => {
    const asked: string[] = []; const hub = base({ askCard: async (id) => { asked.push(id); return { ok: true as const, value: `reply ${id}` } } })
    const r = await hub.ask({ scope: 'profile', id: 'p-eco', message: 'economy news' })
    expect(asked.sort()).toEqual(['c3', 'c4']); expect(r.ok && r.value.answer).toBe('▸ Economy · News\nreply c3\n\n▸ Economy · Numbers\nreply c4'); expect(r.ok && r.value.steps[0]!.children).toHaveLength(2)
  })
  it('the AI writes the answer from the replies; the global key is tried first and a card key after it', async () => {
    const used: Array<string | undefined> = []
    const hub = base({ chat: async (m, id) => { used.push(id); return id === undefined ? null : `AI(${id}): ${m[1]!.content.includes('reply') ? 'saw replies' : 'no'}` }, askCard: async (id) => ({ ok: true as const, value: `reply ${id}` }) })
    const r = await hub.ask({ scope: 'profile', id: 'p-crime', message: 'crime' })
    expect(used).toEqual([undefined, 'c1']); expect(r.ok && r.value).toMatchObject({ ai: true, answer: 'AI(c1): saw replies' })
  })
  it('a workspace agent asks the profile agents (the ones the question is about), which ask their cards, and answers from theirs', async () => {
    const asked: string[] = []; const hub = base({ askCard: async (id) => { asked.push(id); return { ok: true as const, value: `r ${id}` } } })
    const r = await hub.ask({ scope: 'workspace', id: 'w-in', message: 'crime please' })
    expect(r.ok && r.value.steps.map((s) => s.name)).toEqual(['Crime and safety', 'Economy and wealth']); expect(asked.sort()).toEqual(['c1', 'c2', 'c3', 'c4']); expect(asked).not.toContain('c5')
    expect(r.ok && r.value.steps[0]!.children!.map((c) => c.scope)).toEqual(['card', 'card'])
  })
  it('a card that fails does not stop the others; with every card failing the answer says so', async () => {
    const hub = base({ askCard: async (id) => (id === 'c1' ? { ok: false as const, error: 'boom' } : { ok: true as const, value: 'fine' }) })
    const r = await hub.ask({ scope: 'profile', id: 'p-crime', message: 'crime' }); expect(r.ok && r.value.answer).toContain('(no answer: boom)'); expect(r.ok && r.value.answer).toContain('fine')
    expect(await base().ask({ scope: 'profile', id: 'p-crime', message: '   ' })).toMatchObject({ ok: false })
  })
  it('info lists the cards of a scope with the key each one uses', async () => {
    const hub = base({ keyLevel: async (id) => (id === 'c1' ? 'card' : id === 'c2' ? 'global' : 'none') })
    const r = await hub.info({ scope: 'profile', id: 'p-crime' })
    expect(r.ok && r.value).toMatchObject({ name: 'Crime and safety', workspace: 'India', cards: [{ id: 'c1', key: 'card', section: 'News', sites: 0, websites: [] }, { id: 'c2', key: 'global', section: 'Numbers' }] })
    const w = await hub.info({ scope: 'workspace', id: 'w-in' }); expect(w.ok && w.value.profiles).toEqual([{ id: 'p-crime', name: 'Crime and safety', cards: 2 }, { id: 'p-eco', name: 'Economy and wealth', cards: 2 }])
  })
})
