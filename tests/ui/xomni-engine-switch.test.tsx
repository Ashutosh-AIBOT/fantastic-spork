// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ScopeAgentChat } from '../../src/renderer/src/components/agents'
import { engineTurns, engineUnavailable, readEngine } from '../../src/renderer/src/components/agents/engine-chat'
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

const ask = (text: string, agent = 'Xomni'): void => {
  const box = screen.getByLabelText(`Ask ${agent}`)
  fireEvent.change(box, { target: { value: text } }); fireEvent.submit(box.closest('form')!)
}

describe('P14: Xomni can switch between Xomni, OpenClaw, Hermes (and Claude via MCP)', () => {
  it('OpenClaw answers for THIS card: the request carries the card, and the choice is remembered per card', async () => {
    render(<ScopeAgentChat scope="planet" id="l6:earth" title="Earth" />)
    fireEvent.click(screen.getAllByTestId('engine-openclaw')[0]!)
    expect(readEngine('l6:earth', 'xomni')).toBe('openclaw')
    expect(readEngine('l6:mars', 'xomni')).toBe('xomni')
    ask('how many places?', 'OpenClaw')
    await waitFor(() => expect(askEngine).toHaveBeenCalledWith({ engine: 'openclaw', message: 'how many places?', card: { cardId: 'L6:earth', level: 'L6', label: 'Earth' } }))
    expect(agentAsk).not.toHaveBeenCalled()
  })

  it('switching to OpenClaw brings back this card\'s earlier OpenClaw turns only (not Hermes, not Xomni)', async () => {
    // (a fresh chat id: the chat cache is per window, and the first test already talked on l6:earth)
    render(<ScopeAgentChat scope="planet" id="l6:earth-history" title="Earth" />)
    fireEvent.click(screen.getAllByTestId('engine-openclaw')[0]!)
    await waitFor(() => expect(document.body.textContent).toContain('earlier answer'))
    expect(activityRead).toHaveBeenCalledWith(expect.objectContaining({ cardId: 'L6:earth', kinds: ['agent'] }))
    expect(document.body.textContent).not.toContain('Q: [hermes]')
  })

  it('Claude Code answers like Hermes and OpenClaw: its own engine, for this card, never another engine', async () => {
    render(<ScopeAgentChat scope="planet" id="l6:earth" title="Earth" />)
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
    render(<ScopeAgentChat scope="planet" id="l6:earth" title="Earth" />)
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
