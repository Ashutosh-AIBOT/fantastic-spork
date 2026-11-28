import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createAgentHub, type HubCard } from '../../../src/main/collections/agent-hub'
import { AgentMemory } from '../../../src/main/collections/agent-memory'
import { createResearch } from '../../../src/main/research'
import { createModeRunner, loopDepsFor, type ModePorts } from '../../../src/main/research/modes'
import { createToolbox } from '../../../src/main/toolbox'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const cards: HubCard[] = [{ id: 'c1', name: 'News', profileId: 'p1', companyId: 'w1' }]
const m = (o: Record<string, string>) => async () => new Map(Object.entries(o))
const md = readFileSync(join(__dirname, '../../fixtures/toolbox/public-apis.sample.md'), 'utf8')
function setup(replies: string[], aiMode: 'cloud' | 'local' = 'cloud', toolboxOn = true) {
  const tb = createToolbox(mkdtempSync(join(tmpdir(), 'tk-'))); tb.load('public-apis', md, 1); tb.setSettings({ enabled: toolboxOn, tools: { findApi: true, findMcp: true, connector: false } })
  let i = 0; let modelCalls = 0
  const ports: ModePorts = { chat: async () => { modelCalls++; return replies[Math.min(i++, replies.length - 1)]! }, evidence: async () => '[K1] stored fact', toolbox: () => tb, page: { get: async () => ({ status: 404, location: null, contentType: '', text: '', truncated: false }), resolve: async () => ['1.1.1.1'] } }
  const engine = createResearch(new DatabaseSync(':memory:'), (ctx) => loopDepsFor(ports, ctx))
  const hub = createAgentHub({ cards: async () => cards, memory: new AgentMemory(':memory:'), profileNames: m({ p1: 'Daily' }), workspaceNames: m({ w1: 'Home' }), askCard: async () => ({ ok: true as const, value: 'x' }), sites: () => 1, aiMode: () => aiMode, modes: createModeRunner(ports, engine) })
  return { hub, calls: () => modelCalls }
}
const ask = async (h: ReturnType<typeof setup>['hub'], q: string, mode: 'toolkit' | 'deep' | 'timeline', extra = {}) => { const r = await h.ask({ scope: 'profile', id: 'p1', message: q, mode, ...extra }); if (!r.ok) throw new Error(r.error); return r.value }

describe('toolkit mode', () => {
  it('cloud: search_rag then find_public_api then finish; answer carries mode toolkit and the tool steps', async () => {
    const { hub } = setup(['{"action":"search_rag","query":"cats"}', '{"action":"find_public_api","query":"cat facts"}', '{"action":"finish","answer":"Cat Facts is a free API [2].","cites":[2]}'])
    const a = await ask(hub, 'free api for cat facts', 'toolkit')
    expect(a.mode).toBe('toolkit'); expect(a.answer).toContain('Cat Facts'); expect(a.steps[0]!.children!.map((s) => s.name)).toEqual(['search_rag', 'find_public_api', 'finish'])
  })
  it('local: the model is never asked; one deterministic lookup is shown', async () => {
    const { hub, calls } = setup([], 'local'); const a = await ask(hub, 'free cat api', 'toolkit')
    expect(calls()).toBe(0); expect(a.answer).toContain('Deterministic lookup'); expect(a.answer).toContain('Cat Facts'); expect(a.ai).toBe(false)
  })
  it('a tool that fails gives a note and the answer is still produced', async () => {
    const { hub } = setup(['{"action":"find_public_api","query":"cat"}', '{"action":"finish","answer":"Stored fact [1].","cites":[1]}'], 'cloud', false)
    const a = await ask(hub, 'cat api', 'toolkit'); expect(a.steps[0]!.children![0]).toMatchObject({ ok: false }); expect(a.steps[0]!.children![0]!.answer).toContain('switched off'); expect(a.answer.length).toBeGreaterThan(0)
  })
  it('/api asks the model to prefer the API finder', async () => {
    const { hub } = setup(['{"action":"finish","answer":"None [1].","cites":[1]}']); expect((await ask(hub, 'weather', 'toolkit', { toolHint: 'api' })).mode).toBe('toolkit')
  })
  it('deep mode runs a research job and returns its id', async () => {
    const { hub } = setup(['{"action":"search_rag","query":"q"}', '{"action":"finish","answer":"Stored fact [1].","cites":[1]}'])
    const a = await ask(hub, 'what is going on', 'deep'); expect(a.mode).toBe('deep'); expect(a.research).toBeTruthy(); expect(a.answer).toContain('Stored fact')
  })
  it('a count is still answered by the counting tool first, no model, in toolkit and deep', async () => {
    for (const mode of ['toolkit', 'deep'] as const) { const { hub, calls } = setup(['{"action":"finish","answer":"x [1].","cites":[1]}']); const a = await ask(hub, 'how many cards do you have?', mode); expect(a.steps[0]!.tool?.name).toBe('census'); expect(calls()).toBe(0) }
  })
})
