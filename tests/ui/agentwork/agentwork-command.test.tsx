// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseAgentWorkCommand, runAgentWorkCommand } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/renderer'
import { createAgentWorkStore } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/renderer/agentwork-store'
import { handleParentCommand, isParentCommand } from '../../../src/cards-collection/freelancer/renderer/chat/parent-commands'
import type { AgentWorkApi } from '../../../src/shared/contracts/ipc'

const ok = <T,>(v: T) => Promise.resolve({ ok: true as const, ...v })
const bad = (reason: string, message: string) => Promise.resolve({ ok: false as const, reason, message })
const agent = { id: 'a', name: 'R', label: 'Reviewer', purpose: 'Reviews', role: 'r', online: true, presence: 'Online', deliveryMode: 'q' }

function api(over: Record<string, unknown> = {}): AgentWorkApi {
  return {
    health: vi.fn(),
    listAgents: vi.fn(() => ok({ agents: [agent] })),
    dispatch: vi.fn((_r: unknown) => ok({ sessionId: 's-1', message: '' })),
    sessionEvents: vi.fn(() => ok({ events: [] })),
    createAgent: vi.fn(),
    sessionStatus: vi.fn(() => ok({ state: 'ready', checkedAt: 't' })),
    signIn: vi.fn(),
    ...over
  } as unknown as AgentWorkApi
}
const ctx = (a: AgentWorkApi) => ({ projectId: 'p1', projectName: 'Acme', store: createAgentWorkStore(() => a) })

beforeEach(() => window.localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('parseAgentWorkCommand', () => {
  it('parses audits, task, status and agents with an optional payload', () => {
    expect(parseAgentWorkCommand('@agentwork /security : src/main')).toEqual({ name: 'security', payload: 'src/main' })
    expect(parseAgentWorkCommand('  @AgentWork /two-axis')).toEqual({ name: 'two-axis', payload: '' })
    expect(parseAgentWorkCommand('@agentwork /task : do it\nnow')).toEqual({ name: 'task', payload: 'do it\nnow' })
    expect(parseAgentWorkCommand('@agentwork /status')?.name).toBe('status')
  })
  it('is NOT a command unless the message starts with @agentwork and a known /command', () => {
    for (const t of ['@AgentWork #general /send : hi', 'please ask @agentwork /security', '@agentwork hello', '@agentwork /rm : x', '/security', 'agentwork /qa'])
      expect(parseAgentWorkCommand(t)).toBeNull()
  })
})

describe('runAgentWorkCommand', () => {
  it('starts an audit with the project name and reports the real session id', async () => {
    const a = api()
    const reply = await runAgentWorkCommand({ name: 'security', payload: 'src/main' }, ctx(a))
    expect(reply).toBe('Started "Security & Secret Leak Audit" on AgentWork (session s-1). Follow it in the AgentWork tab.')
    const sent = (a.dispatch as ReturnType<typeof vi.fn>).mock.calls[0][0] as { query: string; auditId: string }
    expect(sent.auditId).toBe('security')
    expect(sent.query).toContain('Acme')
    expect(sent.query).toContain('src/main')
  })

  it('reports the real failure and never claims a start', async () => {
    const reply = await runAgentWorkCommand({ name: 'qa', payload: '' }, ctx(api({ dispatch: vi.fn(() => bad('signed_out', 'Sign in to AgentWork to continue.')) })))
    expect(reply).toBe('AgentWork could not start "QA & Test Matrix Verification": Sign in to AgentWork to continue.')
    expect(reply).not.toMatch(/Started|passed/)
  })

  it('/task needs text', async () => {
    const a = api()
    expect(await runAgentWorkCommand({ name: 'task', payload: '' }, ctx(a))).toContain('Add the task after a colon')
    expect(a.dispatch).not.toHaveBeenCalled()
  })

  it('/status and /agents tell the truth about the connection', async () => {
    expect(await runAgentWorkCommand({ name: 'status', payload: '' }, ctx(api()))).toBe('AgentWork is connected.')
    expect(await runAgentWorkCommand({ name: 'status', payload: '' }, ctx(api({ sessionStatus: vi.fn(() => ok({ state: 'signed_out', checkedAt: 't' })) })))).toContain('needs a sign-in')
    expect(await runAgentWorkCommand({ name: 'agents', payload: '' }, ctx(api()))).toBe('- Reviewer (Online): Reviews')
    const down = api({ sessionStatus: vi.fn(() => ok({ state: 'unreachable', checkedAt: 't' })) })
    expect(await runAgentWorkCommand({ name: 'agents', payload: '' }, ctx(down))).toContain('cannot be reached')
    expect(down.listAgents).not.toHaveBeenCalled()
  })
})

describe('handleParentCommand keeps existing behaviour', () => {
  beforeEach(() => {
    ;(window as unknown as { api: unknown }).api = { dashboard: { recordChatMessage: vi.fn().mockResolvedValue(undefined) } }
  })

  it('plain text and unknown @mentions are not commands (the parent answers them itself)', () => {
    for (const text of ['what is blocked?', '@AgentWork #chan /send : hi', '@agentwork hello']) expect(isParentCommand(text)).toBe(false)
    for (const text of ['@agentwork /status', '@slack #general /send : hi', '@teams /ask : hi']) expect(isParentCommand(text)).toBe(true)
  })

  it('@agentwork /status is handled, recorded and answered in the parent chat', async () => {
    ;(window as unknown as { api: { agentwork: AgentWorkApi } }).api.agentwork = api()
    const upsert = vi.fn()
    await handleParentCommand({ text: '@agentwork /status', projectId: 'p-status', projectName: 'Acme', upsertLocal: upsert })
    expect(upsert.mock.calls[0][0]).toMatchObject({ role: 'assistant', authorName: 'AgentWork' })
    const rec = (window as unknown as { api: { dashboard: { recordChatMessage: ReturnType<typeof vi.fn> } } }).api.dashboard.recordChatMessage
    expect(rec).toHaveBeenCalledTimes(2)
  })
})
