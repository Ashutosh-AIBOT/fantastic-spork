// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgentWorkPanel } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/renderer'
import { useAgentWorkStore } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/renderer/agentwork-store'

const ok = <T,>(v: T) => Promise.resolve({ ok: true as const, ...v })
const fail = (reason: string, message: string) => Promise.resolve({ ok: false as const, reason, message })

const agent = { id: 'a1', name: 'Rev', label: 'Reviewer', purpose: 'Reviews code', role: 'reviewer', online: true, presence: 'Online', deliveryMode: 'queue' }

function installApi(over: Record<string, unknown> = {}) {
  const api = {
    sessionStatus: vi.fn(() => ok({ state: 'ready', checkedAt: '2026-11-16T12:00:00Z' })),
    listAgents: vi.fn(() => ok({ agents: [agent] })),
    dispatch: vi.fn((_req: Record<string, unknown>) => ok({ sessionId: 's-1', message: '' })),
    sessionEvents: vi.fn(() => ok({ events: [] })),
    createAgent: vi.fn(() => ok({ agentId: 'x' })),
    signIn: vi.fn(() => ok({ opened: true })),
    health: vi.fn(() => ok({ url: 'u', latencyMs: 42 })),
    ...over
  }
  ;(window as unknown as { api: unknown }).api = { agentwork: api }
  return api
}

const renderPanel = (id = 'card-1') => render(<AgentWorkPanel projectId={id} projectName="Acme" />)
const tab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }))

beforeEach(() => {
  window.localStorage.clear()
  useAgentWorkStore.setState({ byProject: {} })
})
afterEach(() => {
  cleanup()
  delete (window as unknown as { api?: unknown }).api
})

describe('AgentWorkPanel', () => {
  it('shows the connected state and the real agent list', async () => {
    installApi()
    renderPanel()
    expect(await screen.findByText('Connected to AgentWork')).toBeTruthy()
    expect(await screen.findByText('Reviewer')).toBeTruthy()
  })

  it('signed out: shows a sign-in button that opens the portal and disables audit runs', async () => {
    const api = installApi({ sessionStatus: vi.fn(() => ok({ state: 'signed_out', checkedAt: 't' })), listAgents: vi.fn(() => fail('signed_out', 'Sign in')) })
    renderPanel()
    const signIn = await screen.findByRole('button', { name: 'Sign in' })
    fireEvent.click(signIn)
    await waitFor(() => expect(api.signIn).toHaveBeenCalledWith({ projectId: 'card-1' }))
    expect(await screen.findByText(/press Re-check/)).toBeTruthy()
    tab('Audits')
    for (const b of screen.getAllByRole('button', { name: 'Run' })) expect((b as HTMLButtonElement).disabled).toBe(true)
  })

  it('unreachable: says so and offers a re-check, with no invented agents', async () => {
    const api = installApi({ sessionStatus: vi.fn(() => ok({ state: 'unreachable', checkedAt: 't' })) })
    renderPanel()
    expect(await screen.findByText(/Cannot reach AgentWork/)).toBeTruthy()
    expect(screen.getByText('Agents load once AgentWork is connected.')).toBeTruthy()
    api.sessionStatus.mockImplementation(() => ok({ state: 'ready', checkedAt: 't2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Re-check' }))
    expect(await screen.findByText('Connected to AgentWork')).toBeTruthy()
  })

  it('runs an audit: sends the prompt with the project name and shows the run as Running', async () => {
    const api = installApi()
    renderPanel()
    await screen.findByText('Connected to AgentWork')
    tab('Audits')
    fireEvent.click(screen.getAllByRole('button', { name: 'Run' })[0])
    await waitFor(() => expect(api.dispatch).toHaveBeenCalledTimes(1))
    const sent = api.dispatch.mock.calls[0][0] as { query: string }
    expect(sent).toMatchObject({ projectId: 'card-1', auditId: 'security' })
    expect(sent.query).toContain('Acme')
    expect(await screen.findByText('Running')).toBeTruthy()
  })

  it('a failed dispatch is shown as Failed with the real reason and never as a pass', async () => {
    installApi({ dispatch: vi.fn(() => fail('unreachable', 'AgentWork is unreachable.')) })
    renderPanel()
    await screen.findByText('Connected to AgentWork')
    tab('Audits')
    fireEvent.click(screen.getAllByRole('button', { name: 'Run' })[0])
    expect(await screen.findByText('Failed')).toBeTruthy()
    const runs = screen.getByTestId('aw-runs')
    expect(runs.textContent).toContain('AgentWork is unreachable.')
    expect(runs.textContent).not.toMatch(/passed|0 critical|success/i)
  })

  it('logs tab shows the portal events of a run and flips the run to Finished on an end event', async () => {
    installApi({ sessionEvents: vi.fn(() => ok({ events: [{ type: 'tool_call', message: 'scan', timestamp: 't1' }, { type: 'run_completed', message: 'done', timestamp: 't2' }] })) })
    renderPanel()
    await screen.findByText('Connected to AgentWork')
    tab('Audits')
    fireEvent.click(screen.getAllByRole('button', { name: 'Run' })[0])
    expect(await screen.findByText(/Finished/)).toBeTruthy()
    await act(async () => tab('Logs'))
    expect(await screen.findByText('tool_call')).toBeTruthy()
    expect(screen.getByText('run_completed')).toBeTruthy()
  })

  it('API tab explains the shared login and shows the real health result', async () => {
    installApi({ health: vi.fn(() => fail('timeout', 'AgentWork did not answer in time.')) })
    renderPanel('card-77')
    await screen.findByText('Connected to AgentWork')
    tab('API')
    expect(screen.getByText(/Shared with this profile.s AgentWork tab/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Check health' }))
    expect(await screen.findByText('Not healthy: AgentWork did not answer in time.')).toBeTruthy()
  })

  it('without the bridge it reports that instead of pretending to work', async () => {
    delete (window as unknown as { api?: unknown }).api
    renderPanel()
    expect(await screen.findByText('The AgentWork bridge is not available in this window.')).toBeTruthy()
  })
})
