// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { createAgentWorkStore } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/renderer/agentwork-store'
import { deriveRunStatus } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/renderer/run-status'
import type { AgentWorkApi } from '../../../src/shared/contracts/ipc'

const ok = <T,>(v: T) => Promise.resolve({ ok: true as const, ...v })
function makeApi(over: Partial<AgentWorkApi> = {}): AgentWorkApi {
  return {
    health: vi.fn(),
    listAgents: vi.fn(() => ok({ agents: [] })),
    dispatch: vi.fn(() => ok({ sessionId: 's1', message: '' })),
    sessionEvents: vi.fn(() => ok({ events: [] })),
    createAgent: vi.fn(() => ok({ agentId: 'a' })),
    sessionStatus: vi.fn(() => ok({ state: 'ready' as const, checkedAt: 't' })),
    signIn: vi.fn(() => ok({ opened: true as const })),
    ...over
  } as AgentWorkApi
}

describe('deriveRunStatus', () => {
  const ev = (type: string) => ({ type, message: '', timestamp: '' })
  it('is running with no events and never finished by default', () => {
    expect(deriveRunStatus([])).toBe('running')
    expect(deriveRunStatus([ev('tool_call'), ev('llm_generation_end')])).toBe('finished')
  })
  it('failure wins over earlier progress; latest terminal event decides', () => {
    expect(deriveRunStatus([ev('agent_start'), ev('agent_error')])).toBe('failed')
    expect(deriveRunStatus([ev('agent_error'), ev('completed')])).toBe('finished')
  })
})

describe('agentwork store', () => {
  it('keeps each card isolated', async () => {
    const api = makeApi({ listAgents: vi.fn(({ projectId }) => ok({ agents: [{ id: projectId, name: projectId, label: '', purpose: '', role: '', online: true, presence: '', deliveryMode: '' }] })) })
    const store = createAgentWorkStore(() => api)
    await store.getState().loadAgents('A')
    await store.getState().loadAgents('B')
    const s = store.getState().byProject
    expect(s.A.agents.map((a) => a.id)).toEqual(['A'])
    expect(s.B.agents.map((a) => a.id)).toEqual(['B'])
  })

  it('a failed dispatch shows as failed with the real reason, not as a pass', async () => {
    const api = makeApi({ dispatch: vi.fn(() => Promise.resolve({ ok: false as const, reason: 'unreachable' as const, message: 'AgentWork is unreachable.' })) })
    const store = createAgentWorkStore(() => api)
    await store.getState().startRun('A', { auditId: 'security', title: 'Security', query: 'q' })
    const run = store.getState().byProject.A.runs[0]
    expect(run).toMatchObject({ status: 'failed', error: 'AgentWork is unreachable.' })
    expect(run.sessionId).toBeUndefined()
  })

  it('a started run stays running until the portal reports an end event', async () => {
    const events = [{ type: 'tool_call', message: 'x', timestamp: 't' }]
    const api = makeApi({ sessionEvents: vi.fn(() => ok({ events })) })
    const store = createAgentWorkStore(() => api)
    await store.getState().startRun('A', { title: 'QA', query: 'q' })
    const id = store.getState().byProject.A.runs[0].id
    expect(store.getState().byProject.A.runs[0].status).toBe('running')
    await store.getState().pollRun('A', id)
    expect(store.getState().byProject.A.runs[0].status).toBe('running')
    events.push({ type: 'run_completed', message: '', timestamp: 't2' })
    await store.getState().pollRun('A', id)
    expect(store.getState().byProject.A.runs[0].status).toBe('finished')
  })

  it('maps portal states and keeps errors honest', async () => {
    const api = makeApi({ sessionStatus: vi.fn(() => ok({ state: 'signed_out' as const, checkedAt: 't' })) })
    const store = createAgentWorkStore(() => api)
    await store.getState().refreshStatus('A')
    expect(store.getState().byProject.A.portal).toBe('signed_out')
    const down = createAgentWorkStore(() => undefined)
    await down.getState().refreshStatus('A')
    expect(down.getState().byProject.A).toMatchObject({ portal: 'unreachable' })
  })

  it('a 401 while loading agents flips the card to signed out', async () => {
    const api = makeApi({ listAgents: vi.fn(() => Promise.resolve({ ok: false as const, reason: 'signed_out' as const, message: 'Sign in' })) })
    const store = createAgentWorkStore(() => api)
    await store.getState().loadAgents('A')
    expect(store.getState().byProject.A).toMatchObject({ portal: 'signed_out', agentsError: 'Sign in', agentsLoaded: false })
  })

  it('createAgent reloads the directory on success and reports failure otherwise', async () => {
    const api = makeApi()
    const store = createAgentWorkStore(() => api)
    expect(await store.getState().createAgent('A', { name: 'n', role: 'r' })).toBeNull()
    expect(api.listAgents).toHaveBeenCalledTimes(1)
    const bad = makeApi({ createAgent: vi.fn(() => Promise.resolve({ ok: false as const, reason: 'http_error' as const, message: 'nope', status: 500 })) })
    const s2 = createAgentWorkStore(() => bad)
    expect(await s2.getState().createAgent('A', { name: 'n', role: 'r' })).toMatchObject({ ok: false, reason: 'http_error' })
  })

  describe('run history (S7)', () => {
    it('survives a restart per card and keeps cards separate', async () => {
      window.localStorage.clear()
      const api = makeApi()
      const first = createAgentWorkStore(() => api)
      await first.getState().startRun('A', { auditId: 'qa', title: 'QA', query: 'q' })
      await first.getState().startRun('B', { title: 'Other', query: 'q' })
      const second = createAgentWorkStore(() => api)
      await second.getState().refreshStatus('A')
      await second.getState().refreshStatus('B')
      expect(second.getState().byProject.A.runs.map((r) => r.title)).toEqual(['QA'])
      expect(second.getState().byProject.B.runs.map((r) => r.title)).toEqual(['Other'])
      expect(second.getState().byProject.A.runs[0]).toMatchObject({ status: 'running', sessionId: 's1' })
    })

    it('never stores the task text, and a run left "sending" comes back as failed', async () => {
      window.localStorage.clear()
      const never = makeApi({ dispatch: vi.fn(() => new Promise(() => undefined)) as never })
      const store = createAgentWorkStore(() => never)
      void store.getState().startRun('A', { title: 'Stuck', query: 'SECRET-PROMPT-TEXT' })
      await Promise.resolve()
      const raw = window.localStorage.getItem('agentwork-runs:A') ?? ''
      expect(raw).not.toContain('SECRET-PROMPT-TEXT')
      const after = createAgentWorkStore(() => makeApi())
      await after.getState().refreshStatus('A')
      expect(after.getState().byProject.A.runs[0]).toMatchObject({ status: 'failed', error: 'The app closed before the task was sent.' })
    })

    it('ignores corrupt storage', async () => {
      window.localStorage.setItem('agentwork-runs:A', '{not json')
      const store = createAgentWorkStore(() => makeApi())
      await store.getState().refreshStatus('A')
      expect(store.getState().byProject.A.runs).toEqual([])
    })
  })
})
