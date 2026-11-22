import { describe, expect, it } from 'vitest'
import { createAgentHub, onlyKnownLinks, pickRelevant, type HubCard } from '../../../src/main/collections/agent-hub'
import { AgentMemory } from '../../../src/main/collections/agent-memory'

const cards: HubCard[] = [
  { id: 'c1', name: 'Crime and safety · News', profileId: 'p-crime', companyId: 'w-in' }, { id: 'c2', name: 'Crime and safety · Numbers', profileId: 'p-crime', companyId: 'w-in' },
  { id: 'c3', name: 'Economy · News', profileId: 'p-eco', companyId: 'w-in' }, { id: 'c4', name: 'Economy · Numbers', profileId: 'p-eco', companyId: 'w-in' },
  { id: 'c5', name: 'Cinema · News', profileId: 'p-x', companyId: 'w-other' }
]
const names = (m: Record<string, string>) => async () => new Map(Object.entries(m))
const base = (over: Partial<Parameters<typeof createAgentHub>[0]> = {}) => createAgentHub({
  cards: async () => cards, memory: new AgentMemory(':memory:'), profileNames: names({ 'p-crime': 'Crime and safety', 'p-eco': 'Economy and wealth', 'p-x': 'Cinema and music' }), workspaceNames: names({ 'w-in': 'India', 'w-other': 'Other' }),
  askCard: async (id, m) => ({ ok: true as const, value: `${id} says about "${m}"` }), sites: () => 10, ...over
})
const ok = <T>(r: { ok: boolean; value?: T; error?: string }): T => { if (!r.ok) throw new Error(r.error); return r.value as T }

describe('agent hub', () => {
  it('picks the items the question is about first, then the rest, at most max', () => {
    expect(pickRelevant(['Economy', 'Crime and safety', 'Health'], (x) => x, 'what crime happened', 2)).toEqual(['Crime and safety', 'Economy'])
  })
  it('a card agent answers by itself; a card that does not exist is an error', async () => {
    const hub = base(); expect(ok(await hub.ask({ scope: 'card', id: 'c1', message: 'hello' })).answer).toBe('c1 says about "hello"'); expect(await hub.ask({ scope: 'card', id: 'nope', message: 'x' })).toMatchObject({ ok: false })
  })
  it('a profile agent asks only its own cards and joins their replies when there is no AI', async () => {
    const asked: string[] = []; const hub = base({ askCard: async (id) => { asked.push(id); return { ok: true as const, value: `reply ${id}` } } })
    const a = ok(await hub.ask({ scope: 'profile', id: 'p-eco', message: 'economy news' }))
    expect(asked.sort()).toEqual(['c3', 'c4']); expect(a.answer).toBe('▸ Economy · News\nreply c3\n\n▸ Economy · Numbers\nreply c4'); expect(a.steps[0]!.children).toHaveLength(2)
  })
  it('a question about structure is answered from its own knowledge: how many workspaces, profiles and cards, and nobody below is asked', async () => {
    const asked: string[] = []; const hub = base({ askCard: async (id) => { asked.push(id); return { ok: true as const, value: 'x' } } })
    const a = ok(await hub.ask({ scope: 'planet', id: 'earth', message: 'who are you and what do you control' }))
    expect(asked).toEqual([]); expect(a.answer).toContain('2 workspaces, 3 profiles, 5 cards following 50 websites'); expect(a.answer).toContain('Earth (own workspaces) (2 workspaces, 5 cards)'); expect(a.answer).toContain('India (2 profiles, 4 cards)'); expect(a.steps[0]!.children).toEqual([])
    const w = ok(await hub.ask({ scope: 'workspace', id: 'w-in', message: 'which profiles are in this workspace?' })); expect(w.answer).toContain('- **Crime and safety** — 2 cards'); expect(w.steps[0]!.tool?.name).toBe('census')
  })
  it('the planet agent asks the workspace that the question is about, which asks its profiles, which ask their cards; the search picks them by what they know', async () => {
    const asked: string[] = []; const hub = base({ askCard: async (id) => { asked.push(id); return { ok: true as const, value: `r ${id}` } } })
    const a = ok(await hub.ask({ scope: 'planet', id: 'earth', message: 'cinema and music news' }))
    expect(a.steps[0]!.children!.map((s) => s.name)).toEqual(['Other']); expect(a.steps[0]!.children![0]!.children!.map((s) => s.name)).toEqual(['Cinema and music']); expect(asked).toEqual(['c5'])
    expect(a.steps[0]!.children![0]!.score).toBeGreaterThan(0); expect(a.steps[0]!.children![0]!.asked).toBe('cinema and music news')
  })
  it('the AI writes from the agent\'s own knowledge and the replies; the global key first, a card key after it', async () => {
    const used: Array<string | undefined> = []; let system = ''
    const hub = base({ chat: async (m, id) => { used.push(id); system = m[0]!.content; return id === undefined ? null : 'AI answer' } })
    const a = ok(await hub.ask({ scope: 'profile', id: 'p-crime', message: 'crime' }))
    expect(used.slice(-2)).toEqual([undefined, 'c1']); expect(a).toMatchObject({ ai: true, answer: 'AI answer' }); expect(system).toContain('Profile "Crime and safety"'); expect(system).toContain('- **Title**')
  })
  it('a card that fails does not stop the others; every answer is saved and can be read back with who was asked what', async () => {
    const hub = base({ askCard: async (id) => (id === 'c1' ? { ok: false as const, error: 'boom' } : { ok: true as const, value: 'fine' }) })
    const a = ok(await hub.ask({ scope: 'profile', id: 'p-crime', message: 'crime' })); expect(a.answer).toContain('(no answer: boom)'); expect(a.answer).toContain('fine')
    expect(await hub.ask({ scope: 'profile', id: 'p-crime', message: '   ' })).toMatchObject({ ok: false })
    const list = ok(hub.traces({ scope: 'profile', id: 'p-crime' })); expect(list.map((t) => t.question)).toEqual(['crime']); const back = ok(hub.trace(a.traceId!)); expect(back.detail.steps[0]!.children).toHaveLength(2); expect(hub.trace(999)).toMatchObject({ ok: false })
  })
  it('info lists the cards with the key each uses, the workspaces under the planet, and the counts day by day', async () => {
    const hub = base({ keyLevel: async (id) => (id === 'c1' ? 'card' : 'global') })
    expect(ok(await hub.info({ scope: 'profile', id: 'p-crime' }))).toMatchObject({ name: 'Crime and safety', workspace: 'India', cards: [{ id: 'c1', key: 'card', sites: 10 }, { id: 'c2', key: 'global' }] })
    const p = ok(await hub.info({ scope: 'planet', id: 'earth' })); expect(p.workspaces).toEqual([{ id: 'w-in', name: 'India', code: 'O11', profiles: 2, cards: 4 }, { id: 'w-other', name: 'Other', code: 'O12', profiles: 1, cards: 1 }]); expect(p.history![0]).toMatchObject({ workspaces: 2, cards: 5 })
  })
  it('a link the agents did not give is removed from the written answer; the ones they gave stay', () => {
    const known = '▸ Crime\n- Fire in Delhi https://www.thehindu.com/news/fire'
    expect(onlyKnownLinks('- **Fire** — The Hindu · https://www.thehindu.com/news/fire\n- **Made up** — Site · https://example.com/x', known)).toBe('- **Fire** — The Hindu · https://www.thehindu.com/news/fire\n- **Made up** — Site')
  })
  it('words that only name the asking agent do not decide which agent below is asked (India asked about crime in India asks the crime profile)', async () => {
    const asked: string[] = []; const hub = base({ askCard: async (id) => { asked.push(id); return { ok: true as const, value: 'r' } } })
    const a = ok(await hub.ask({ scope: 'workspace', id: 'w-in', message: 'what crime news is there in India' })); expect(a.steps[0]!.children!.map((s) => s.name)).toEqual(['Crime and safety']); expect(asked.sort()).toEqual(['c1', 'c2'])
  })
  it('one question never asks more than 20 card agents, however broad it is (which websites are failing)', async () => {
    const many: HubCard[] = Array.from({ length: 120 }, (_, i) => ({ id: `m${i}`, name: `Topic ${Math.floor(i / 3)} · Card ${i % 3}`, profileId: `mp${Math.floor(i / 3)}`, companyId: 'w-big' }))
    let asked = 0; const hub = base({ cards: async () => many, askCard: async () => { asked++; return { ok: true as const, value: 'x' } } })
    const a = ok(await hub.ask({ scope: 'planet', id: 'earth', message: 'which websites are failing and why' })); expect(asked).toBeLessThanOrEqual(20); expect(asked).toBeGreaterThan(0); expect(a.steps[0]!.children).toHaveLength(1)
  })
  it('the planet agent sees every world: system users, Voids Plans and the person\'s own workspaces, not only the chosen one', async () => {
    const all: HubCard[] = [{ id: 'a', name: 'Crime · News', profileId: 'p1', companyId: 'sys-co-cn-01' }, { id: 'b', name: 'Top · News', profileId: 'p2', companyId: 'sys-co-tr-01' }, { id: 'c', name: 'Own', profileId: 'p3', companyId: 'my-ws' }, { id: 'd', name: 'Plan', profileId: 'p4', companyId: 'vp-ashutosh-co-1' }, { id: 'e', name: 'Domain', profileId: 'p5', companyId: 'sys-co-01' }]
    const a = ok(await base({ cards: async () => all }).ask({ scope: 'planet', id: 'earth', message: 'who are you' }))
    expect(a.answer).toContain('5 workspaces'); for (const w of ['Country News (1 workspaces', 'Trending (1 workspaces', 'Voids Plans (1 workspaces', 'Domains-Lord (1 workspaces', 'Earth (own workspaces) (1 workspaces']) expect(a.answer).toContain(w)
  })
  it('a plain count is answered by the tool: no AI and no agent is asked, and a new card is counted the next time', async () => {
    let chats = 0; const asked: string[] = []; const live = [...cards]
    const hub = base({ cards: async () => live, chat: async () => { chats++; return 'x' }, askCard: async (id) => { asked.push(id); return { ok: true as const, value: 'r' } } })
    const a = ok(await hub.ask({ scope: 'planet', id: 'earth', message: 'how many workspaces, profiles and cards do you control?' }))
    expect(a.answer).toBe('- **2 workspaces**\n- **3 profiles**\n- **5 cards**'); expect(a.steps[0]!.tool?.name).toBe('census'); expect(a.ai).toBe(false); expect(chats).toBe(0); expect(asked).toEqual([])
    live.push({ id: 'c6', name: 'New · News', profileId: 'p-crime', companyId: 'w-in' })
    expect(ok(await hub.ask({ scope: 'planet', id: 'earth', message: 'how many cards' })).answer).toBe('**6 cards**.'); expect(ok(await hub.ask({ scope: 'workspace', id: 'w-in', message: 'how many cards in each profile' })).answer).toContain('- **Crime and safety** — 3 cards')
    expect(ok(await hub.ask({ scope: 'profile', id: 'p-crime', message: 'how many cards' })).answer).toBe('**3 cards**.')
  })
  it('an agent counts only its own part: a workspace agent does not know the other workspaces', async () => {
    const a = ok(await base().ask({ scope: 'workspace', id: 'w-in', message: 'how many workspaces and cards' })); expect(a.answer).toBe('- **1 workspace**\n- **4 cards**')
  })
  it('every agent has a short code that never changes: X0 for the planet, O11, O12 for the Observers, P21, P22 for profiles, C31, C32 for cards; a new one gets the next number', async () => {
    const live = [...cards]; const hub = base({ cards: async () => live })
    const p = ok(await hub.info({ scope: 'planet', id: 'earth' })); expect(p.code).toBe('X0'); expect(p.workspaces!.map((w) => w.code).sort()).toEqual(['O11', 'O12'])
    const w = ok(await hub.info({ scope: 'workspace', id: 'w-in' })); expect(w.code).toMatch(/^O1\d+$/); expect(w.profiles.map((x) => x.code).sort()).toEqual(['P21', 'P22']); expect(w.cards.map((c) => c.code)).toEqual(['C31', 'C32', 'C33', 'C34'])
    live.unshift({ id: 'new', name: 'New', profileId: 'p-new', companyId: 'w-new' }) // a new workspace in front of the others does not renumber them
    const again = ok(await hub.info({ scope: 'planet', id: 'earth' })); expect(again.workspaces!.find((x) => x.id === 'w-new')!.code).toBe('O13'); expect(again.workspaces!.find((x) => x.id === 'w-in')!.code).toBe(p.workspaces!.find((x) => x.id === 'w-in')!.code)
    const a = ok(await hub.ask({ scope: 'workspace', id: 'w-in', message: 'what crime news is there' })); expect(a.steps[0]!.code).toBe(w.code); expect(a.steps[0]!.children![0]!.code).toBe('P21')
  })
})
