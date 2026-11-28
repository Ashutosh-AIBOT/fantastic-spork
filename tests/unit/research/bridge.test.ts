import { describe, expect, it } from 'vitest'
import { parseAction } from '../../../src/main/research/actions'
import { runJob, type LoopDeps } from '../../../src/main/research/loop'
import { askHermes } from '../../../src/main/laptop/hermes'
import { toolOn, DEFAULTS } from '../../../src/main/toolbox/settings'

const job = { id: 'j', question: 'q', mode: 'deep' as const, budgetSec: 60, state: 'queued' as const, startedAt: 0, steps: [] }
const deps = (o: Partial<LoopDeps>): LoopDeps => ({ model: async () => '', searchRag: async () => 'x', findApi: async () => 'x', findMcp: async () => 'x', readPage: async (u) => ({ url: u, title: '', text: '', sourceDate: null, fetchedAt: 1, bytes: 0, truncated: false }), ...o })
describe('Hermes bridge', () => {
  it('ACP answer is used; a refused permission is reported; no gateway falls back to the one-shot chat', async () => {
    expect(await askHermes('q', { acp: async () => ({ text: 'from acp', refused: ['run ls'] }), oneshot: async () => 'x' })).toMatchObject({ text: 'from acp', via: 'acp', note: expect.stringContaining('refused') })
    expect(await askHermes('q', { acp: async () => { throw new Error('Gateway inaccessible') }, oneshot: async () => 'one-shot' })).toMatchObject({ text: 'one-shot', via: 'oneshot', note: expect.stringContaining('Gateway') })
  })
  it('Xomni can delegate one question to Hermes only when the card allows it; the answer is data', async () => {
    let asked = ''; let n = 0
    const script = async (): Promise<string> => (n++ ? '{"action":"finish","answer":"Hermes said hi [1].","cites":[1]}' : '{"action":"ask_agent","agent":"hermes","question":"say hi"}')
    const on = await runJob(job, deps({ model: script, askAgent: async (_a, q) => { asked = q; return 'hi from hermes' } }), new AbortController().signal)
    expect(asked).toBe('say hi'); expect(on.state).toBe('done'); n = 0
    const off = await runJob(job, deps({ model: script }), new AbortController().signal)
    expect(off.steps[0]).toMatchObject({ action: 'ask_agent', ok: false }); expect(off.steps[0]!.note).toContain('off')
  })
  it('only hermes can be asked, and the switch is off by default', () => {
    expect(parseAction('{"action":"ask_agent","agent":"openclaw","question":"x"}').ok).toBe(false); expect(parseAction('{"action":"ask_agent","agent":"hermes","question":"x"}').ok).toBe(true)
    expect(toolOn(DEFAULTS, 'agents', 'c1')).toBe(false); expect(toolOn({ ...DEFAULTS, cards: { c1: { agents: true } } }, 'agents', 'c1')).toBe(true)
  })
})
