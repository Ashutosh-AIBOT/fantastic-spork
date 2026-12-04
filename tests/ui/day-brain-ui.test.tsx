// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DayBrainPanel } from '../../src/renderer/src/components/smart-ai/stats/DayBrainPanel'
import { DayDraft } from '../../src/renderer/src/components/agents/DayDraft'
import { ModeSwitch, ScopeAgentChat } from '../../src/renderer/src/components/agents'
import type { ChatMode } from '../../src/renderer/src/lib/chats/chat-mode'
import { useCardChatControls } from '../../src/renderer/src/components/agents/use-card-chat-controls'
import { RightSidebarControls } from '../../src/renderer/src/components/smart-ai/RightSidebarControls'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'
import type { DayBrainView } from '../../src/shared/day-brain'

const base = (o: Partial<DayBrainView> = {}): DayBrainView => ({ enabled: false, time: '08:00', engine: 'hermes', maxRunsPerDay: 2, date: '2026-11-29', runs: 0, running: false, draft: null, ...o })
const state = vi.fn(); const act = vi.fn(); const schedulesAdd = vi.fn(); const schedulesList = vi.fn()
beforeEach(() => {
  localStorage.clear(); state.mockReset().mockResolvedValue({ ok: true, value: base() }); act.mockReset(); schedulesAdd.mockReset().mockResolvedValue({ ok: true, value: {} }); schedulesList.mockReset().mockResolvedValue({ ok: true, value: [] })
  Object.assign(window, { api: { collections: { dayBrainState: state, dayBrainAct: act, schedulesAdd, schedulesList, agentTraces: vi.fn().mockResolvedValue({ ok: true, value: [] }), activityRead: vi.fn().mockResolvedValue({ ok: true, value: [] }) } } })
  useCurrentCard.setState({ ctx: { cardId: 'c1', level: 'L11', label: 'Profile Home' } })
})
afterEach(cleanup)

describe('day brain in the app: a switch that is OFF, and a draft you approve', () => {
  it('the panel: off by default, explains it only drafts, every control sends one action', async () => {
    render(<DayBrainPanel />)
    expect((await screen.findByTestId('daybrain-switch') as HTMLInputElement).checked).toBe(false)
    expect(screen.getByTestId('daybrain-status').textContent).toContain('0/2 agent runs used'); expect(document.body.textContent).toContain('only writes drafts')
    act.mockResolvedValue({ ok: true, value: base({ enabled: true }) })
    fireEvent.click(screen.getByTestId('daybrain-switch')); await waitFor(() => expect(act).toHaveBeenCalledWith({ action: 'enable', on: true }))
    fireEvent.change(screen.getByTestId('daybrain-engine'), { target: { value: 'agy' } }); await waitFor(() => expect(act).toHaveBeenCalledWith({ action: 'setEngine', engine: 'agy' }))
    fireEvent.change(screen.getByTestId('daybrain-time'), { target: { value: '07:30' } }); await waitFor(() => expect(act).toHaveBeenCalledWith({ action: 'setTime', time: '07:30' }))
    fireEvent.click(screen.getByTestId('daybrain-run')); await waitFor(() => expect(act).toHaveBeenCalledWith({ action: 'runNow' }))
  })
  it('the panel shows why it waits and the last problem; a refused action shows its reason', async () => {
    state.mockResolvedValue({ ok: true, value: base({ enabled: true, runs: 2, waiting: 'on battery', lastError: 'hermes is not running', draft: null }) })
    act.mockResolvedValue({ ok: false, error: 'The daily budget of 2 agent runs is used up; it renews tomorrow.' })
    render(<DayBrainPanel />)
    expect((await screen.findByTestId('daybrain-status')).textContent).toContain('waiting: on battery'); expect(screen.getByTestId('daybrain-error').textContent).toContain('hermes is not running')
    fireEvent.click(screen.getByTestId('daybrain-run')); expect((await screen.findByTestId('daybrain-act-error')).textContent).toContain('budget')
  })
  it('the draft shows in Goals mode only; its tasks go to the schedule only when you click; discard removes it', async () => {
    const draft = { date: '2026-11-29', createdAt: '2026-11-29T08:03:00', engine: 'hermes', text: '**Goal** earn', tasks: [{ title: 'Check the repo', minutes: 30, priority: 1 as const }] }
    state.mockResolvedValue({ ok: true, value: base({ draft, runs: 2 }) })
    localStorage.setItem('cosmic:engine:l6:dd', 'agy')
    function Harness(): React.JSX.Element {
      const [mode, setMode] = useState<ChatMode>('normal')
      return (<><ModeSwitch mode={mode} onChange={(m) => { setMode(m); useCardChatControls.getState().setEntry('l6:dd', { mode: m }) }} /><RightSidebarControls scope="planet" id="l6:dd" title="Dd" /><ScopeAgentChat scope="planet" id="l6:dd" title="Dd" session="s" mode={mode} /></>)
    }
    render(<Harness />)
    expect(screen.queryByTestId('day-draft')).toBeNull() // Chat mode: not shown
    fireEvent.click(screen.getByTestId('mode-goals'))
    expect(await screen.findByTestId('day-draft')).toBeTruthy(); expect(document.body.textContent).toContain('It is only a draft')
    await screen.findByTestId('plan-actions'); expect(schedulesAdd).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('day-draft-toggle')); expect(document.body.textContent).toContain('earn')
    act.mockResolvedValue({ ok: true, value: base() }); fireEvent.click(screen.getByTestId('day-draft-discard'))
    await waitFor(() => expect(screen.queryByTestId('day-draft')).toBeNull()); expect(act).toHaveBeenCalledWith({ action: 'discard' })
  })
  it('no draft, no banner', async () => { render(<DayDraft />); await new Promise((r) => setTimeout(r, 20)); expect(screen.queryByTestId('day-draft')).toBeNull() })
})

describe('re-plan and cancel (B-10)', () => {
  it('a proposal shows its reason and tasks and needs a click; cancel asks first', async () => {
    const withP = base({ proposal: { date: '2026-11-29', createdAt: 'x', engine: 'hermes', reason: '1 critical item arrived on the desk since the plan', text: 't', tasks: [{ title: 'Handle the deadline', minutes: 45, priority: 1 }] } }); state.mockResolvedValue({ ok: true, value: withP })
    render(<DayBrainPanel />); const box = await screen.findByTestId('daybrain-proposal'); expect(box.textContent).toMatch(/critical item/); expect(box.textContent).toContain('Handle the deadline'); expect(act).not.toHaveBeenCalled()
    act.mockResolvedValue({ ok: true, value: withP }); fireEvent.click(screen.getByTestId('daybrain-accept')); await waitFor(() => expect(act).toHaveBeenCalledWith({ action: 'acceptProposal' }))
    fireEvent.click(screen.getByTestId('daybrain-dismiss')); await waitFor(() => expect(act).toHaveBeenCalledWith({ action: 'dismissProposal' }))
    act.mockResolvedValue({ ok: true, value: base() })
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false); fireEvent.click(screen.getByTestId('daybrain-cancel')); expect(act).not.toHaveBeenCalledWith({ action: 'cancelToday' })
    ask.mockReturnValue(true); fireEvent.click(screen.getByTestId('daybrain-cancel')); await waitFor(() => expect(act).toHaveBeenCalledWith({ action: 'cancelToday' }))
  })
})
