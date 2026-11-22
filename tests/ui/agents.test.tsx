// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FormattedAnswer } from '../../src/renderer/src/components/agents/FormattedAnswer'
import { CxShell } from '../../src/renderer/src/components/agents/CxShell'
import { AnswerSources, referencesOf } from '../../src/renderer/src/components/agents/AnswerSources'
import { ProfileAgentPage, ScopeAgentChat, TracePage, XomniPage } from '../../src/renderer/src/components/agents'
import { useAgentPages } from '../../src/renderer/src/lib/agent-pages'

const info = { scope: 'profile', id: 'p1', name: 'Crime and safety', workspace: 'India', about: 'Crime, police and courts.', profiles: [], cards: [{ id: 'c1', name: 'Crime · News', section: 'News', sites: 24, websites: ['Site A', 'Site B'], profile: 'Crime and safety', key: 'card' }, { id: 'c2', name: 'Crime · Numbers', section: 'Numbers', sites: 12, websites: [], profile: 'Crime and safety', key: 'global' }] }
const agentAsk = vi.fn(); const agentInfo = vi.fn(); const saveAiSettings = vi.fn()
beforeEach(() => {
  agentAsk.mockReset().mockResolvedValue({ ok: true, value: { answer: 'Two murders were reported.', ai: true, traceId: 7, question: 'What is new today?', steps: [{ scope: 'profile', id: 'p1', name: 'Crime and safety', answer: 'x', ok: true, ms: 1200, children: [{ scope: 'card', id: 'c1', name: 'Crime · News', answer: 'card reply', ok: true, ms: 300 }] }] } })
  agentInfo.mockReset().mockResolvedValue({ ok: true, value: info }); saveAiSettings.mockReset().mockResolvedValue({})
  Object.assign(window, { api: { collections: { agentAsk, agentInfo, agentTraces: vi.fn().mockResolvedValue({ ok: true, value: [] }), agentTrace: vi.fn() }, dashboard: { saveAiSettings } } })
  useAgentPages.getState().close()
})
afterEach(cleanup)

describe('agents', () => {
  it('a chat asks its agent and shows the answer with who answered, down to the card', async () => {
    render(<ScopeAgentChat scope="profile" id="p1" title="Agent of Crime" suggestions={['What is new today?']} />)
    fireEvent.click(screen.getByText('What is new today?'))
    await waitFor(() => expect(screen.getByTestId('msg-agent').textContent).toContain('Two murders were reported.'))
    expect(agentAsk).toHaveBeenCalledWith({ scope: 'profile', id: 'p1', message: 'What is new today?' }); fireEvent.click(screen.getByTestId('show-information')); expect(useAgentPages.getState().trace?.steps[0]!.children).toHaveLength(1) // the answer can be opened to see who was asked
  })
  it('an agent that cannot answer says so in the chat', async () => {
    agentAsk.mockResolvedValue({ ok: false, error: 'No key' }); render(<ScopeAgentChat scope="workspace" id="w" title="Observer" />)
    fireEvent.change(screen.getByLabelText('Ask Observer'), { target: { value: 'hello' } }); fireEvent.submit(screen.getByLabelText('Ask Observer').closest('form')!)
    await waitFor(() => expect(screen.getByTestId('msg-agent').textContent).toContain('I could not answer: No key'))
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
    expect(screen.getByTestId('cx-right').textContent).toContain('Ask something')
    fireEvent.click(screen.getByText('What is new today?')); await waitFor(() => expect(screen.getAllByTestId('source-agent')).toHaveLength(2)); expect(screen.getByTestId('panel-agents').textContent).toContain('card reply')
    fireEvent.click(screen.getByRole('tab', { name: 'Profile info' })); expect(useAgentPages.getState().page).toEqual({ kind: 'info', profileId: 'p1' })
  })
  it('Profile info says what the profile is about and shows one card at a time with its websites', async () => {
    useAgentPages.getState().open('info', 'p1'); render(<ProfileAgentPage top={100} />)
    await waitFor(() => expect(screen.getByTestId('profile-info').textContent).toContain('Crime, police and courts.'))
    fireEvent.click(screen.getAllByTestId('dash-card')[0]!); expect(screen.getByText('Site A')).toBeTruthy(); expect(screen.getByText('Talk to this card\'s agent')).toBeTruthy()
    fireEvent.click(screen.getByTestId('nav-profile')); expect(screen.getByTestId('profile-info')).toBeTruthy()
  })
  it('an answer is shown formatted: a line with a link becomes a row with its title, source and link; bold and group headings are kept', () => {
    render(<FormattedAnswer text={'Two items.\n▸ Crime · News\n- **Fire in Delhi** — The Hindu · https://www.thehindu.com/news/fire\nSee [a link](https://example.org/x) too.'} />)
    const link = screen.getByRole('link', { name: /Fire in Delhi/ }); expect(link.getAttribute('href')).toBe('https://www.thehindu.com/news/fire'); expect(link.textContent).toContain('thehindu.com'); expect(link.textContent).toContain('The Hindu')
    expect(screen.getByText('Crime · News')).toBeTruthy(); expect(screen.getByRole('link', { name: 'a link' }).getAttribute('href')).toBe('https://example.org/x')
  })
  it('Show information opens the page that says how the answer was made: every agent, what it was asked, what it knew and what it said', () => {
    const step = { scope: 'workspace', id: 'w', name: 'India', ok: true, ms: 2300, asked: 'q', knows: 'Workspace India has 2 profiles.', answer: 'Top answer', children: [{ scope: 'profile', id: 'p', name: 'Crime and safety', ok: true, ms: 900, score: 3.2, asked: 'q', knows: 'Profile', answer: 'Child answer', children: [{ scope: 'card', id: 'c', name: 'Crime · News', ok: false, ms: 100, asked: 'q', answer: 'boom' }] }] }
    useAgentPages.getState().openTrace({ answer: 'Top answer', ai: true, question: 'What happened?', steps: [step] } as never); render(<TracePage />)
    expect(screen.getAllByTestId('trace-node')).toHaveLength(3); expect(screen.getByText('What happened?')).toBeTruthy(); expect(screen.getByText('3 agents took part')).toBeTruthy(); expect(screen.getByText('matched 3.2')).toBeTruthy(); expect(screen.getByText('Child answer')).toBeTruthy()
    fireEvent.click(screen.getByText('Close')); expect(useAgentPages.getState().trace).toBeNull()
  })
  it('Planet Xomni lists the workspaces, chats with the planet agent, and shows the earlier questions with a way back to how they were answered', async () => {
    agentInfo.mockResolvedValue({ ok: true, value: { scope: 'planet', id: 'earth', name: 'Planet', workspace: '', about: '', profiles: [], cards: [], workspaces: [{ id: 'w-in', name: 'India', profiles: 14, cards: 28 }], history: [] } })
    const traces = vi.fn().mockResolvedValue({ ok: true, value: [{ n: 4, at: Date.now() - 120000, scope: 'planet', id: 'earth', question: 'How many workspaces?', answer: 'Two' }] }); const trace = vi.fn().mockResolvedValue({ ok: true, value: { row: { n: 4, question: 'How many workspaces?' }, detail: { answer: 'Two', ai: false, steps: [] } } })
    Object.assign(window, { api: { collections: { agentAsk, agentInfo, agentTraces: traces, agentTrace: trace }, dashboard: { saveAiSettings } } })
    useAgentPages.getState().openXomni('planet', 'earth'); render(<XomniPage top={100} />)
    await waitFor(() => expect(screen.getByText('Connected observers')).toBeTruthy()); fireEvent.click(screen.getByText('Connected observers')); expect(screen.getAllByTestId('xomni-workspace')).toHaveLength(1); expect(screen.getByTestId('xomni-title').textContent).toContain('1 workspaces, 14 profiles, 28 cards'); expect(screen.getByTestId('xomni-page').textContent).toContain('Planet Xomni')
    fireEvent.click(screen.getByText('How many workspaces, profiles and cards do you control?')); expect(agentAsk).toHaveBeenCalledWith({ scope: 'planet', id: 'earth', message: 'How many workspaces, profiles and cards do you control?' })
    await waitFor(() => expect(screen.getAllByTestId('past-question')).toHaveLength(1)); fireEvent.click(screen.getByTestId('past-question')); await waitFor(() => expect(screen.getAllByTestId('msg-user').map((e) => e.textContent)).toContain('How many workspaces?')) // an earlier chat comes back into the conversation
    fireEvent.click(screen.getByTestId('xomni-workspace')); expect(useAgentPages.getState().xomni).toEqual({ scope: 'workspace', id: 'w-in' })
  })
  it('the sources sidebar gives each agent\'s short reference and the links they gave, once each', () => {
    const step = { scope: 'workspace', id: 'w', name: 'India', ok: true, ms: 1000, answer: 'Top', children: [{ scope: 'profile', id: 'p', name: 'Crime', ok: true, ms: 500, answer: '- **Fire in Delhi** — The Hindu · https://www.thehindu.com/news/fire\n- Same https://www.thehindu.com/news/fire' }] }
    expect(referencesOf([step] as never)).toEqual([{ url: 'https://www.thehindu.com/news/fire', title: 'Fire in Delhi', by: 'Crime' }])
    render(<AnswerSources answer={{ answer: 'Top', ai: true, question: 'q', steps: [step] } as never} />)
    expect(screen.getAllByTestId('source-agent')).toHaveLength(2); expect(screen.getByTestId('reference').textContent).toContain('thehindu.com')
  })
  it('an answer counted by the tool says so: which tool, how it was called, and that no AI was used', () => {
    const step = { scope: 'planet', id: 'earth', name: 'Planet', ok: true, ms: 40, asked: 'how many cards', answer: '**8 cards**.', tool: { name: 'census', call: 'census(cards, total, all in scope)' }, children: [] }
    useAgentPages.getState().openTrace({ answer: '**8 cards**.', ai: false, question: 'how many cards', steps: [step] } as never); render(<TracePage />)
    expect(screen.getByTestId('tool-used').textContent).toContain('census(cards, total, all in scope)'); expect(screen.getByTestId('tool-used').textContent).toContain('no AI used')
  })
  it('both sidebars can be dragged wider or narrower (keyboard too, double-click resets) and minimised to a strip; the sizes are remembered', () => {
    localStorage.removeItem('cosmic:cx-layout')
    const shell = (): React.JSX.Element => <CxShell top={100} label="x" testId="shell" left={<p>left</p>} title="T" actions={null} right={<p>right</p>} rightOpen={false}><p>body</p></CxShell>
    const { unmount } = render(shell()); const root = screen.getByTestId('shell')
    expect(root.style.getPropertyValue('--cx-l')).toBe('268px'); expect(root.style.getPropertyValue('--cx-r')).toBe('340px')
    fireEvent.keyDown(screen.getByTestId('grip-left'), { key: 'ArrowRight' }); expect(root.style.getPropertyValue('--cx-l')).toBe('284px')
    fireEvent.keyDown(screen.getByTestId('grip-right'), { key: 'ArrowLeft' }); expect(root.style.getPropertyValue('--cx-r')).toBe('356px') // the right grip moves the other way: left makes it wider
    for (let i = 0; i < 40; i++) fireEvent.keyDown(screen.getByTestId('grip-left'), { key: 'ArrowRight' }); expect(root.style.getPropertyValue('--cx-l')).toBe('440px') // never wider than the limit
    fireEvent.doubleClick(screen.getByTestId('grip-left')); expect(root.style.getPropertyValue('--cx-l')).toBe('268px')
    fireEvent.click(screen.getByTestId('toggle-left')); expect(screen.getByTestId('cx-left').className).toContain('collapsed'); expect(root.style.getPropertyValue('--cx-l')).toBe('44px'); expect(screen.queryByTestId('grip-left')).toBeNull()
    fireEvent.click(screen.getByTestId('toggle-right')); expect(screen.getByTestId('cx-right').className).toContain('collapsed'); expect(root.style.getPropertyValue('--cx-r')).toBe('44px')
    unmount(); render(shell()); expect(screen.getByTestId('cx-left').className).toContain('collapsed'); expect(screen.getByTestId('cx-right').className).toContain('collapsed') // remembered
    fireEvent.click(screen.getByTestId('toggle-left')); fireEvent.click(screen.getByTestId('toggle-right')); localStorage.removeItem('cosmic:cx-layout')
  })
  it('the Observer page of a workspace has only its own Observer (with its code), not the other workspaces', async () => {
    agentInfo.mockImplementation(async (r: { scope: string }) => ({ ok: true, value: r.scope === 'planet' ? { scope: 'planet', id: 'earth', name: 'Planet', code: 'X0', workspace: '', about: '', profiles: [], cards: [], workspaces: [{ id: 'w1', name: 'India', code: 'O11', profiles: 14, cards: 28 }, { id: 'w2', name: 'Japan', code: 'O12', profiles: 14, cards: 28 }] } : { scope: 'workspace', id: 'w1', name: 'India', code: 'O11', workspace: '', about: '', profiles: [{ id: 'p', name: 'P', code: 'P21', cards: 2 }], cards: [] } }))
    useAgentPages.getState().openXomni('workspace', 'w1'); render(<XomniPage top={100} />)
    await waitFor(() => expect(screen.getByTestId('xomni-observer').textContent).toContain('O11')); expect(screen.getByTestId('xomni-observer').textContent).toContain('India'); expect(screen.queryByTestId('xomni-workspace')).toBeNull(); expect(screen.queryByText('Japan')).toBeNull()
  })
  it('the tool calls of an answer are one quiet line in the chat, opened only when you want them; the right sidebar has sections that minimise', async () => {
    render(<><ScopeAgentChat scope="profile" id="p1" title="Agent" suggestions={['What is new today?']} /><AnswerSources answer={{ answer: 'a', ai: true, question: 'q', steps: [{ scope: 'profile', id: 'p1', name: 'Crime', code: 'P21', ok: true, ms: 1500, children: [{ scope: 'card', id: 'c1', name: 'Crime · News', code: 'C31', ok: true, ms: 800, answer: 'card reply' }], answer: 'x' }] } as never} /></>)
    fireEvent.click(screen.getByText('What is new today?')); await waitFor(() => expect(screen.getByTestId('tool-calls')).toBeTruthy())
    expect(screen.getByTestId('tool-calls').textContent).toContain('Used 1 agent'); expect((screen.getByTestId('tool-calls') as HTMLDetailsElement).open).toBe(false); expect(screen.getByTestId('tool-calls').textContent).toContain('News'); expect(screen.queryByText('Tool calls')).toBeNull() // the tool calls are in the chat, not in the sidebar
    const calls = screen.getByTestId('tool-calls') as HTMLDetailsElement; fireEvent.click(screen.getByText('Expand all')); expect(calls.querySelectorAll('details[open]').length).toBeGreaterThan(1); fireEvent.click(screen.getByText('Collapse all')); expect(calls.querySelectorAll('li details[open]')).toHaveLength(0)
    fireEvent.click(screen.getByText('Agents')); expect(screen.queryAllByTestId('source-agent')).toHaveLength(0); fireEvent.click(screen.getByText('Agents')); expect(screen.getAllByTestId('source-agent')).toHaveLength(2)
  })
})
