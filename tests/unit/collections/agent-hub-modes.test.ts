import { describe, expect, it } from 'vitest'
import { createAgentHub, type HubCard } from '../../../src/main/collections/agent-hub'
import { AgentMemory } from '../../../src/main/collections/agent-memory'

const cards: HubCard[] = [{ id: 'c1', name: 'News', profileId: 'p1', companyId: 'w1' }, { id: 'c2', name: 'Numbers', profileId: 'p1', companyId: 'w1' }]
const m = (o: Record<string, string>) => async () => new Map(Object.entries(o))
const make = (over: Partial<Parameters<typeof createAgentHub>[0]> = {}) => createAgentHub({
  cards: async () => cards, memory: new AgentMemory(':memory:'), profileNames: m({ p1: 'Daily' }), workspaceNames: m({ w1: 'Home' }),
  askCard: async (id) => ({ ok: true as const, value: `reply ${id}` }), sites: () => 4, ...over
})
const val = <T>(r: { ok: boolean; value?: T; error?: string }): T => { if (!r.ok) throw new Error(r.error); return r.value as T }

describe('answer modes in the hub', () => {
  it("defaults to fast and keeps today's answer", async () => {
    const a = val(await make().ask({ scope: 'profile', id: 'p1', message: 'news please' }))
    expect(a.mode).toBe('fast'); expect(a.answer).toContain('reply c1')
  })
  it('marks weak evidence when fewer than 2 stored facts are found, and not when there are enough', async () => {
    const thin = val(await make({ evidence: async () => '[K1] one' }).ask({ scope: 'profile', id: 'p1', message: 'news please' }))
    const rich = val(await make({ evidence: async () => '[K1] a\n[K2] b\n[K3] c' }).ask({ scope: 'profile', id: 'p1', message: 'news please' }))
    expect(thin.weak).toBe(true); expect(rich.weak).toBe(false)
  })
  it('a mode refused for the AI mode returns the reason and no model call', async () => {
    let calls = 0; const hub = make({ aiMode: () => 'local', chat: async () => { calls++; return 'x' } })
    const r = await hub.ask({ scope: 'profile', id: 'p1', message: 'news', mode: 'deep' })
    expect(r).toMatchObject({ ok: false }); expect((r as { error: string }).error).toContain('cloud'); expect(calls).toBe(0)
  })
  it.each(['fast', 'toolkit', 'deep', 'timeline'] as const)('a count is answered by the counting tool first in %s mode, never weak, no model call', async (mode) => {
    let calls = 0; const hub = make({ aiMode: () => 'cloud', chat: async () => { calls++; return 'x' } })
    const a = val(await hub.ask({ scope: 'planet', id: 'earth', message: 'how many cards do you have?', mode }))
    expect(a.steps[0]!.tool?.name).toBe('census'); expect(a.answer).toMatch(/2/); expect(a.weak).toBe(false); expect(calls).toBe(0)
  })
})
