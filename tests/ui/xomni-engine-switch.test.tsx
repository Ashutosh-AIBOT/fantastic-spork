// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ModeSwitch, RecentChats, ScopeAgentChat } from '../../src/renderer/src/components/agents'
import type { ChatMode } from '../../src/renderer/src/lib/chats/chat-mode'
import { useCardChatControls } from '../../src/renderer/src/components/agents/use-card-chat-controls'
import { RightSidebarControls } from '../../src/renderer/src/components/smart-ai/RightSidebarControls'
import { convKey, getConv, listConvs, renameConv } from '../../src/renderer/src/lib/chats/conversations'
import { allEngineTurns, engineSeed, engineTurns, engineUnavailable, readEngine } from '../../src/renderer/src/components/agents/engine-chat'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'
import { scopedEngineMessage } from '../../src/main/laptop/agent-bridge'
import type { ActivityEvent } from '../../src/shared/card-activity'

const ev = (t: number, detail: string, cardId = 'L6:earth'): ActivityEvent => ({ t, kind: 'agent', cardId, level: 'L6', detail }) as ActivityEvent
const askEngine = vi.fn(); const agentAsk = vi.fn(); const activityRead = vi.fn()

beforeEach(() => {
  localStorage.clear()
  askEngine.mockReset().mockResolvedValue({ ok: true, value: 'OpenClaw says hi' })
  agentAsk.mockReset().mockResolvedValue({ ok: true, value: { answer: 'Xomni answer', ai: true, steps: [], question: 'q' } })
  activityRead.mockReset().mockResolvedValue({ ok: true, value: [ev(1, 'Q: [openclaw] earlier question | A: earlier answer'), ev(2, 'Q: [hermes] other | A: no')] })
  Object.assign(window, { api: { collections: { agentAsk, agentBridgeAskEngine: askEngine, activityRead, agentTraces: vi.fn().mockResolvedValue({ ok: true, value: [] }) } } })
  useCurrentCard.setState({ ctx: { cardId: 'L6:earth', level: 'L6', label: 'Earth' } })
})
afterEach(cleanup)

function ChatHarness(props: Parameters<typeof ScopeAgentChat>[0]): React.JSX.Element {
  const [mode, setMode] = useState<ChatMode>('normal')
  return (
    <>
      <ModeSwitch mode={mode} onChange={(m) => { setMode(m); useCardChatControls.getState().setEntry(props.id, { mode: m }) }} />
      <RightSidebarControls scope={props.scope} id={props.id} title={props.title} />
      <ScopeAgentChat {...props} mode={mode} />
    </>
  )
}
const renderChat = (props: Parameters<typeof ScopeAgentChat>[0]): ReturnType<typeof render> => render(<ChatHarness {...props} />)

const ask = (text: string, agent?: string): void => {
  const box = agent ? screen.getByLabelText(`Ask ${agent}`) : (document.querySelector('textarea') as HTMLTextAreaElement)
  fireEvent.change(box, { target: { value: text } }); fireEvent.submit(box.closest('form')!)
}

describe('P14: Xomni can switch between Xomni, OpenClaw, Hermes (and Claude via MCP)', () => {
  it('OpenClaw answers for THIS card: the request carries the card, and the choice is remembered per card', async () => {
    renderChat({ scope: "planet", id: "l6:earth", title: "Earth" })
    fireEvent.click(screen.getAllByTestId('engine-openclaw')[0]!)
    expect(readEngine('l6:earth', 'xomni')).toBe('openclaw')
    expect(readEngine('l6:mars', 'xomni')).toBe('xomni')
    ask('how many places?', 'OpenClaw')
    await waitFor(() => expect(askEngine).toHaveBeenCalledWith({ engine: 'openclaw', message: 'how many places?', card: { cardId: 'L6:earth', level: 'L6', label: 'Earth' } }))
    expect(agentAsk).not.toHaveBeenCalled()
  })

  it('a NEW chat starts empty: the card\'s earlier OpenClaw turns are not pulled back into it', async () => {
    localStorage.setItem('cosmic:engine:l6:earth-new', 'openclaw')
    renderChat({ scope: "planet", id: "l6:earth-new", title: "Earth", session: "3" })
    await new Promise((r) => setTimeout(r, 30))
    expect(document.body.textContent).not.toContain('earlier answer')
    expect(activityRead).not.toHaveBeenCalled()
  })

  it('the chat list shows every agent\'s turns of this card (OpenClaw, Hermes, Claude Code, AGY) and reopens one with its own agent', async () => {
    activityRead.mockResolvedValue({ ok: true, value: [ev(1, 'Q: [openclaw] first | A: a1'), ev(2, 'Q: [agy] second | A: a2')] })
    const opened: unknown[] = []
    render(<RecentChats scope="card" id="l6:earth-list" version={0} onOpen={() => undefined} onOpenTurn={(t) => opened.push(engineSeed(t))} />)
    const rows = await screen.findAllByTestId('past-question')
    expect(rows.map((r) => r.textContent)).toEqual([expect.stringContaining('second'), expect.stringContaining('first')])
    fireEvent.click(rows[0]!)
    expect(opened).toEqual([expect.objectContaining({ question: 'second', answer: 'a2', engine: 'agy' })])
    expect(readEngine('l6:earth-list', 'xomni')).toBe('agy')
    expect(allEngineTurns([ev(5, 'Q: [claude] c | A: x')])[0]?.engine).toBe('claude')
  })

  it('one chat holds many messages: two questions are ONE conversation, saved, sent to the agent with the chat so far', async () => {
    localStorage.setItem('cosmic:engine:l6:earth-conv', 'agy')
    renderChat({ scope: "planet", id: "l6:earth-conv", title: "Earth", session: "chat-a" })
    ask('first question', 'AGY')
    await waitFor(() => expect(askEngine).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(document.body.textContent).toContain('OpenClaw says hi'))
    ask('second question', 'AGY')
    await waitFor(() => expect(askEngine).toHaveBeenCalledTimes(2))
    expect(askEngine.mock.calls[0]![0].history).toBeUndefined()
    expect(askEngine.mock.calls[1]![0].history).toMatch(/Earlier in this chat:[\s\S]*User: first question[\s\S]*Assistant: OpenClaw says hi/)
    const k = convKey('planet', 'l6:earth-conv')
    await waitFor(() => expect(getConv(k, 'chat-a')?.msgs.length).toBe(4))
    expect(listConvs(k)).toHaveLength(1)
    expect(listConvs(k)[0]!.title).toBe('first question')
  })

  it('the chat list: one row per chat, open another, rename it (kept), delete it', async () => {
    const k = convKey('card', 'p1')
    localStorage.setItem('cosmic:convs-since:card|p1', '1')
    const { saveConv } = await import('../../src/renderer/src/lib/chats/conversations')
    saveConv(k, 'a', [{ id: 1, mine: true, text: 'alpha question' }, { id: 2, mine: false, text: 'x' }, { id: 3, mine: true, text: 'more' }], Date.now() - 1000)
    saveConv(k, 'b', [{ id: 1, mine: true, text: 'beta question' }], Date.now())
    const picked: string[] = []
    render(<RecentChats scope="card" id="p1" version={0} onOpen={() => undefined} activeConv="b" onPickConv={(c) => picked.push(c)} />)
    const rows = await screen.findAllByTestId('conv-open')
    expect(rows.map((r) => r.textContent)).toEqual(['beta question', 'alpha question'])
    fireEvent.click(rows[1]!)
    expect(picked).toEqual(['a'])
    fireEvent.click(screen.getAllByTestId('conv-rename')[1]!)
    const input = screen.getByTestId('conv-rename-input')
    fireEvent.change(input, { target: { value: 'My plan' } }); fireEvent.keyDown(input, { key: 'Enter' })
    expect(getConv(k, 'a')?.title).toBe('My plan')
    saveConv(k, 'a', [{ id: 1, mine: true, text: 'alpha question' }, { id: 2, mine: false, text: 'x' }, { id: 3, mine: true, text: 'more' }, { id: 4, mine: false, text: 'y' }])
    expect(getConv(k, 'a')?.title).toBe('My plan')
    renameConv(k, 'b', '   ')
    expect(getConv(k, 'b')?.title).toBe('beta question')
    fireEvent.click(screen.getAllByTestId('conv-delete')[0]!)
    expect(listConvs(k).map((c) => c.id)).toEqual(['a'])
  })

  it('Goals mode: the goal becomes a background job on Hermes (Xomni itself is not used), the reply replaces "working", the chat stays free', async () => {
    let finish: (v: unknown) => void = () => undefined
    askEngine.mockImplementationOnce(() => new Promise((r) => { finish = r }))
    renderChat({ scope: "planet", id: "l6:earth-goals", title: "Earth", session: "g1" })
    fireEvent.click(screen.getByTestId('mode-goals'))
    ask('earn my first 5000 a month')
    await waitFor(() => expect(screen.getByTestId('job-status').textContent).toContain('working'))
    expect((document.querySelector('textarea') as HTMLTextAreaElement).disabled).toBe(false) // not blocked
    const call = askEngine.mock.calls.at(-1)![0]
    expect(call.engine).toBe('hermes'); expect(call.message).toMatch(/GOALS MODE[\s\S]*Goal: earn my first 5000 a month/)
    finish({ ok: true, value: '**Goal** earn 5000' })
    await waitFor(() => expect(screen.getByTestId('job-status').textContent).toContain('done'))
    expect(document.body.textContent).toContain('earn 5000')
    expect(agentAsk).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('mode-normal')) // back to Chat: a normal question is answered by Xomni as before
    ask('hello')
    await waitFor(() => expect(agentAsk).toHaveBeenCalledTimes(1))
  })

  it('System mode sends the laptop\'s routines as facts; a failed job says so', async () => {
    const schedulesSystem = vi.fn().mockResolvedValue({ ok: true, value: [{ title: 'Morning routine', cadenceText: 'every day 07:00', lastRun: '2026-11-29 07:00', lastOutcome: 'warn', detail: '11 findings' }] })
    Object.assign((window as unknown as { api: { collections: Record<string, unknown> } }).api.collections, { schedulesSystem })
    askEngine.mockResolvedValueOnce({ ok: false, error: 'hermes is not running' })
    localStorage.setItem('cosmic:engine:l6:earth-sys', 'agy')
    renderChat({ scope: "planet", id: "l6:earth-sys", title: "Earth", session: "s1" })
    fireEvent.click(screen.getByTestId('mode-system'))
    ask('what did the system do today?', 'AGY')
    await waitFor(() => expect(askEngine).toHaveBeenCalled())
    const call = askEngine.mock.calls.at(-1)![0]
    expect(call.engine).toBe('agy'); expect(call.message).toContain('SYSTEM MODE'); expect(call.message).toContain('Morning routine (every day 07:00): last run 2026-11-29 07:00, result warn, 11 findings')
    await waitFor(() => expect(screen.getByTestId('job-status').textContent).toContain('could not finish'))
    expect(document.body.textContent).toContain('hermes is not running')
  })

  it('format chips: the chosen answer format goes to the agent with the question (chat and Goals jobs), Auto adds nothing', async () => {
    localStorage.setItem('cosmic:engine:l6:earth-fmt', 'agy')
    renderChat({ scope: "planet", id: "l6:earth-fmt", title: "Earth", session: "f1" })
    ask('plain one', 'AGY')
    await waitFor(() => expect(askEngine).toHaveBeenCalledTimes(1))
    expect(askEngine.mock.calls[0]![0].message).toBe('plain one')
    fireEvent.click(screen.getByTestId('format-table'))
    expect(localStorage.getItem('cosmic:chat-format:l6:earth-fmt')).toBe('table')
    await waitFor(() => expect(document.body.textContent).toContain('OpenClaw says hi'))
    ask('compare them', 'AGY')
    await waitFor(() => expect(askEngine).toHaveBeenCalledTimes(2))
    expect(askEngine.mock.calls[1]![0].message).toMatch(/^Answer format: TABLE\.[\s\S]*\ncompare them$/)
    fireEvent.click(screen.getByTestId('mode-goals')); ask('a goal', 'AGY')
    await waitFor(() => expect(askEngine).toHaveBeenCalledTimes(3))
    expect(askEngine.mock.calls[2]![0].message).toContain('Answer format: TABLE.')
  })

  it('one-click starters: each mode has its own; clicking one sends it in that mode as a job; Chat mode has none', async () => {
    renderChat({ scope: "planet", id: "l6:earth-quick", title: "Earth", session: "q1" })
    expect(screen.queryByTestId('mode-quick')).toBeNull()
    fireEvent.click(screen.getByTestId('mode-system'))
    fireEvent.click(screen.getByTestId('quick-digest'))
    await waitFor(() => expect(askEngine).toHaveBeenCalledTimes(1))
    expect(askEngine.mock.calls[0]![0].message).toMatch(/SYSTEM MODE[\s\S]*Read today's most important scraped items/)
    fireEvent.click(screen.getByTestId('mode-goals')); expect(screen.queryByTestId('quick-digest')).toBeNull(); expect(screen.queryByTestId('mode-quick')).toBeNull()
  })

  it('every answer shows which agent gave it and how long it took', async () => {
    localStorage.setItem('cosmic:engine:l6:earth-meta', 'hermes')
    renderChat({ scope: "planet", id: "l6:earth-meta", title: "Earth", session: "m1" })
    ask('hello there', 'Hermes')
    await waitFor(() => expect(screen.getByTestId('answer-meta').textContent).toMatch(/^hermes · \d+\.\d s$/))
  })

  it('B2: the Morning digest answer is saved as today\'s context file; other System answers are not', async () => {
    const save = vi.fn().mockResolvedValue({ ok: true, value: true })
    Object.assign((window as unknown as { api: { collections: Record<string, unknown> } }).api.collections, { contextSaveDigest: save })
    askEngine.mockResolvedValue({ ok: true, value: '**AI**: a famous repo today' })
    renderChat({ scope: "planet", id: "l6:earth-digest", title: "Earth", session: "d1" })
    fireEvent.click(screen.getByTestId('mode-system')); fireEvent.click(screen.getByTestId('quick-waiting'))
    await waitFor(() => expect(screen.getByTestId('job-status').textContent).toContain('done')); expect(save).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('quick-digest'))
    await waitFor(() => expect(save).toHaveBeenCalledWith({ text: '**AI**: a famous repo today' }))
  })

  it('Claude Code answers like Hermes and OpenClaw: its own engine, for this card, never another engine', async () => {
    renderChat({ scope: "planet", id: "l6:earth", title: "Earth" })
    const claude = screen.getAllByTestId('engine-claude')[0] as HTMLButtonElement
    expect(claude.disabled).toBe(false)
    fireEvent.click(claude)
    expect(readEngine('l6:earth', 'xomni')).toBe('claude')
    ask('what changed today?', 'Claude Code')
    await waitFor(() => expect(askEngine).toHaveBeenCalledWith({ engine: 'claude', message: 'what changed today?', card: { cardId: 'L6:earth', level: 'L6', label: 'Earth' } }))
    expect(agentAsk).not.toHaveBeenCalled()
    expect(engineUnavailable('claude')).toBeNull()
  })

  it('AGY is a fifth engine: switchable, answered by its own engine for this card', async () => {
    renderChat({ scope: "planet", id: "l6:earth", title: "Earth" })
    const agy = screen.getAllByTestId('engine-agy')[0] as HTMLButtonElement
    expect(agy.disabled).toBe(false)
    fireEvent.click(agy)
    expect(readEngine('l6:earth', 'xomni')).toBe('agy')
    ask('what changed today?', 'AGY')
    await waitFor(() => expect(askEngine).toHaveBeenCalledWith({ engine: 'agy', message: 'what changed today?', card: { cardId: 'L6:earth', level: 'L6', label: 'Earth' } }))
    expect(agentAsk).not.toHaveBeenCalled()
  })

  it('parses agent turns per engine, oldest first', () => {
    expect(engineTurns([ev(5, 'Q: [hermes] b | A: 2'), ev(3, 'Q: [hermes] a | A: 1'), ev(4, 'Q: [openclaw] x | A: y'), ev(6, 'from Parent: Q: [hermes] z | A: w')], 'hermes'))
      .toEqual([{ t: 3, question: 'a', answer: '1' }, { t: 5, question: 'b', answer: '2' }])
  })

  it('the agent is told which card is asking and to stay inside its scope', () => {
    const m = scopedEngineMessage('list cards', { cardId: 'L6:earth', level: 'L6', label: 'Earth' })
    expect(m).toMatch(/^\[Cosmic card "Earth" \(L6, id L6:earth\)\. Answer only about this card and the cards inside it/)
    expect(m.endsWith('\nlist cards')).toBe(true)
    expect(scopedEngineMessage('plain')).toBe('plain')
  })
})
