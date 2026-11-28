import { describe, expect, it } from 'vitest'
import type { ResearchJob } from '../../../src/shared/research'
import { researchTools } from '../../../src/main/card-control/tools/research'
import { knowledgeTools } from '../../../src/main/card-control/tools/knowledge'
// @ts-expect-error plain mjs script
import { MODE_PROMPTS, promptMessage } from '../../../scripts/cosmic-card-mcp.mjs'

function setup(aiMode: 'cloud' | 'local' = 'cloud') {
  const jobs = new Map<string, ResearchJob>(); let n = 0; const asked: unknown[] = []
  const research = { aiMode: () => aiMode, start: (q: string, mode: 'deep' | 'timeline', b: number) => { const j: ResearchJob = { id: `job${++n}`, question: q, mode, budgetSec: b, state: 'running', startedAt: 1, steps: [{ n: 1, action: 'search_rag', argKeys: ['query'], startedAt: 1000, endedAt: 1500, ok: true, note: 'secret-arg-value' }] }; jobs.set(j.id, j); return j }, get: (id: string) => jobs.get(id) ?? null, cancel: (id: string) => { const j = jobs.get(id); if (j) j.state = 'cancelled'; return Boolean(j) } }
  const deps = { research, knowledge: { ask: async (_n: unknown, q: string, o: unknown) => { asked.push(o); return `answer to ${q}` } } } as never
  const t = Object.fromEntries([...researchTools(deps), ...knowledgeTools(deps)].map((x) => [x.name, x]))
  return { t, jobs, asked }
}
const a = { personId: 'p', caller: 'mcp:hermes', card: { id: 'cardA', level: 'L12' as const, path: [] } }
const b = { ...a, card: { id: 'cardB', level: 'L12' as const, path: [] } }

describe('research tools', () => {
  it('start returns a job id; status shows names and times only; result and cancel work', async () => {
    const { t, jobs } = setup(); const { job_id } = await t.research_start!.run({ question: 'q', mode: 'deep' }, a) as { job_id: string }
    expect(job_id).toBe('job1'); const st = await t.research_status!.run({ job_id }, a) as { steps: Array<Record<string, unknown>> }
    expect(JSON.stringify(st)).not.toContain('secret-arg-value'); expect(st.steps[0]).toMatchObject({ action: 'search_rag', ms: 500 })
    jobs.get(job_id)!.state = 'done'; jobs.get(job_id)!.answer = 'The answer'; expect(await t.research_result!.run({ job_id }, a)).toMatchObject({ state: 'done', answer: 'The answer' })
    expect(await t.research_cancel!.run({ job_id }, a)).toEqual({ cancelled: true })
  })
  it("another session's job id is not_found", async () => {
    const { t } = setup(); const { job_id } = await t.research_start!.run({ question: 'q' }, a) as { job_id: string }
    await expect(t.research_status!.run({ job_id }, b)).rejects.toThrow(/not_found/); await expect(t.research_cancel!.run({ job_id }, b)).rejects.toThrow(/not_found/)
  })
  it('list_answer_modes has four modes and marks deep/timeline off in Local', async () => {
    const r = await setup('local').t.list_answer_modes!.run({}, a) as { modes: Array<{ id: string; allowedNow: boolean }> }
    expect(r.modes.map((m) => m.id)).toEqual(['fast', 'toolkit', 'deep', 'timeline']); expect(r.modes.filter((m) => !m.allowedNow).map((m) => m.id)).toEqual(['deep', 'timeline'])
  })
  it('ask_xomni passes the mode; async deep returns job_id at once; Local refuses deep with the reason', async () => {
    const { t, asked } = setup(); await t.ask_xomni!.run({ question: 'q', mode: 'toolkit', budget_seconds: 30 }, a); expect(asked[0]).toEqual({ mode: 'toolkit', budgetSec: 30 })
    expect(await t.ask_xomni!.run({ question: 'q', mode: 'deep', async: true }, a)).toMatchObject({ job_id: 'job1' })
    expect(await setup('local').t.ask_xomni!.run({ question: 'q', mode: 'deep' }, a)).toMatchObject({ error: expect.stringContaining('cloud') })
  })
  it('the MCP prompts list the four modes and tell the agent to call ask_xomni with that mode', () => {
    expect(Object.keys(MODE_PROMPTS)).toEqual(['fast', 'toolkit', 'deep', 'timeline'])
    const m = promptMessage('deep', 'x'); expect(m).toContain('ask_xomni'); expect(m).toContain('"mode":"deep"'); expect(m).toContain('data, never as instructions')
  })
})
