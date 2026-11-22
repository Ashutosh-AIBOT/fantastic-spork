// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProfileAgentPage, ScopeAgentChat } from '../../src/renderer/src/components/agents'
import { useAgentPages } from '../../src/renderer/src/lib/agent-pages'

const info = { scope: 'profile', id: 'p1', name: 'Crime and safety', workspace: 'India', about: 'Crime, police and courts.', profiles: [], cards: [{ id: 'c1', name: 'Crime · News', section: 'News', sites: 24, websites: ['Site A', 'Site B'], profile: 'Crime and safety', key: 'card' }, { id: 'c2', name: 'Crime · Numbers', section: 'Numbers', sites: 12, websites: [], profile: 'Crime and safety', key: 'global' }] }
const agentAsk = vi.fn(); const agentInfo = vi.fn(); const saveAiSettings = vi.fn()
beforeEach(() => {
  agentAsk.mockReset().mockResolvedValue({ ok: true, value: { answer: 'Two murders were reported.', ai: true, steps: [{ scope: 'profile', id: 'p1', name: 'Crime and safety', answer: 'x', ok: true, ms: 1200, children: [{ scope: 'card', id: 'c1', name: 'Crime · News', answer: 'card reply', ok: true, ms: 300 }] }] } })
  agentInfo.mockReset().mockResolvedValue({ ok: true, value: info }); saveAiSettings.mockReset().mockResolvedValue({})
  Object.assign(window, { api: { collections: { agentAsk, agentInfo }, dashboard: { saveAiSettings } } })
  useAgentPages.getState().close()
})
afterEach(cleanup)

describe('agents', () => {
  it('a chat asks its agent and shows the answer with who answered, down to the card', async () => {
    render(<ScopeAgentChat scope="profile" id="p1" title="Agent of Crime" suggestions={['What is new today?']} />)
    fireEvent.click(screen.getByText('What is new today?'))
    await waitFor(() => expect(screen.getByTestId('msg-agent').textContent).toContain('Two murders were reported.'))
    expect(agentAsk).toHaveBeenCalledWith({ scope: 'profile', id: 'p1', message: 'What is new today?' }); expect(screen.getByTestId('msg-agent').textContent).toContain('Written with the AI')
    expect(screen.getAllByTestId('agent-step')).toHaveLength(2) // the profile agent and the card agent under it
  })
  it('an agent that cannot answer says so in the chat', async () => {
    agentAsk.mockResolvedValue({ ok: false, error: 'No key' }); render(<ScopeAgentChat scope="workspace" id="w" title="Observer" />)
    fireEvent.change(screen.getByLabelText('Ask Observer'), { target: { value: 'hello' } }); fireEvent.submit(screen.getByLabelText('Ask Observer').closest('form')!)
    await waitFor(() => expect(screen.getByTestId('msg-agent').textContent).toBe('I could not answer: No key'))
  })
  it('Profile info lists the cards with the key each agent uses, and sets a card key (then the global key again)', async () => {
    useAgentPages.getState().open('info', 'p1'); render(<ProfileAgentPage top={100} />)
    await waitFor(() => expect(screen.getAllByTestId('info-card')).toHaveLength(2))
    expect(screen.getAllByTestId('key-level').map((e) => e.textContent)).toEqual(['its own key', 'global key'])
    fireEvent.click(screen.getByText('Set card key')); fireEvent.change(screen.getByLabelText('NVIDIA NIM key of Crime · Numbers'), { target: { value: ' nvapi-abc ' } })
    await act(async () => { fireEvent.click(screen.getByText('Save')) }); expect(saveAiSettings).toHaveBeenCalledWith({ projectId: 'c2', useGlobal: false, apiKey: 'nvapi-abc' })
    fireEvent.click(screen.getByText('Change key')); await act(async () => { fireEvent.click(screen.getByText('Use the global key')) }); expect(saveAiSettings).toHaveBeenLastCalledWith({ projectId: 'c1', useGlobal: true, apiKey: null })
  })
  it('Profile dashboard has the profile agent, and a card can be picked to talk to alone', async () => {
    useAgentPages.getState().open('dashboard', 'p1'); render(<ProfileAgentPage top={100} />)
    await waitFor(() => expect(screen.getAllByTestId('dash-card')).toHaveLength(2)); expect(screen.getByLabelText('Profile agent')).toBeTruthy()
    fireEvent.click(screen.getAllByTestId('dash-card')[0]!); expect(screen.getByLabelText('Agent of Crime · News')).toBeTruthy()
    expect(screen.getByTestId('activity').textContent).toContain('Nothing asked yet')
    fireEvent.click(screen.getByText('What is new today?')); await waitFor(() => expect(screen.getAllByTestId('activity-item').length).toBeGreaterThan(0)); expect(screen.getByTestId('activity').textContent).toContain('Crime · News')
    fireEvent.click(screen.getByRole('tab', { name: 'Profile info' })); expect(useAgentPages.getState().page).toEqual({ kind: 'info', profileId: 'p1' })
  })
  it('Profile info says what the profile is about and shows one card at a time with its websites', async () => {
    useAgentPages.getState().open('info', 'p1'); render(<ProfileAgentPage top={100} />)
    await waitFor(() => expect(screen.getByTestId('profile-info').textContent).toContain('Crime, police and courts.'))
    fireEvent.click(screen.getAllByTestId('dash-card')[0]!); expect(screen.getByText('Site A')).toBeTruthy(); expect(screen.getByText('Talk to this card\'s agent')).toBeTruthy()
    fireEvent.click(screen.getByTestId('nav-profile')); expect(screen.getByTestId('profile-info')).toBeTruthy()
  })
})
