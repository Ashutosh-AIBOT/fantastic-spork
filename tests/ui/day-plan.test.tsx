// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PlanActions } from '../../src/renderer/src/components/agents/PlanActions'
import { ModeSwitch, ScopeAgentChat } from '../../src/renderer/src/components/agents'
import type { ChatMode } from '../../src/renderer/src/lib/chats/chat-mode'
import { useCardChatControls } from '../../src/renderer/src/components/agents/use-card-chat-controls'
import { RightSidebarControls } from '../../src/renderer/src/components/smart-ai/RightSidebarControls'
import { extractPlan, planDay, type PlanTask } from '../../src/renderer/src/lib/planner/day-plan'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'

const t = (title: string, minutes: number, priority: 1 | 2 | 3 = 2, extra: Partial<PlanTask> = {}): PlanTask => ({ title, minutes, priority, ...extra })
const at = (h: number, m = 0): Date => new Date(2026, 10, 29, h, m)

describe('day planner (D3)', () => {
  it('no overlaps, small even gaps, important first', () => {
    const r = planDay([t('Low', 30, 3), t('Top', 60, 1), t('Mid', 45, 2)], { start: '09:00', end: '18:00', gapMin: 10 })
    expect(r.plan.map((p) => [p.title, p.start, p.end])).toEqual([['Top', '09:00', '10:00'], ['Mid', '10:10', '10:55'], ['Low', '11:05', '11:35']])
    expect(r.gaps).toEqual([10, 10]); expect(r.dropped).toEqual([]); expect(r.totalMinutes).toBe(135)
  })
  it('a fixed task keeps its time and the others flow around it; later start from "now"', () => {
    const r = planDay([t('Call', 30, 1, { fixedAt: '10:00' }), t('A', 60, 2), t('B', 30, 2)], { start: '09:00', end: '18:00', now: at(9, 12) })
    expect(r.plan.map((p) => [p.title, p.start])).toEqual([['B', '09:15'], ['Call', '10:00'], ['A', '10:40']])
    for (let i = 1; i < r.plan.length; i++) expect(r.plan[i]!.start >= r.plan[i - 1]!.end).toBe(true)
  })
  it('what does not fit before the end of the day is dropped, and a clashing fixed task is dropped', () => {
    const r = planDay([t('First', 60, 1, { fixedAt: '09:00' }), t('Big', 300, 1), t('Small', 30, 2), t('Clash', 60, 1, { fixedAt: '09:30' })], { start: '09:00', end: '12:00' })
    expect(r.dropped.map((d) => d.title).sort()).toEqual(['Big', 'Clash'].sort()); expect(r.plan.map((p) => p.title)).toEqual(['First', 'Small'])
  })
  it('extractPlan reads the json block, hides it from the text, and ignores bad entries', () => {
    const r = extractPlan('**Goal** x\n\n```json\n[{"title":"Check repo","minutes":30,"priority":1,"reason":"famous today"},{"title":"","minutes":10},{"title":"Too long","minutes":9999}]\n```')
    expect(r.text).toBe('**Goal** x'); expect(r.tasks).toEqual([expect.objectContaining({ title: 'Check repo', minutes: 30, priority: 1, reason: 'famous today' })])
    expect(extractPlan('no block').tasks).toEqual([]); expect(extractPlan('```json\nnot json\n```').tasks).toEqual([])
  })
})

describe('Goals plan → schedules, only when the person clicks', () => {
  const schedulesAdd = vi.fn(); const schedulesList = vi.fn(); const askEngine = vi.fn()
  beforeEach(() => {
    localStorage.clear(); schedulesAdd.mockReset().mockResolvedValue({ ok: true, value: {} }); schedulesList.mockReset().mockResolvedValue({ ok: true, value: [] })
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(at(8, 0))
    Object.assign(window, { api: { collections: { schedulesAdd, schedulesList, agentBridgeAskEngine: askEngine, agentTraces: vi.fn().mockResolvedValue({ ok: true, value: [] }), activityRead: vi.fn().mockResolvedValue({ ok: true, value: [] }) } } })
    useCurrentCard.setState({ ctx: { cardId: 'c1', level: 'L11', label: 'Profile Home', path: [{ level: 'L11', id: 'c1', name: 'Profile Home' }] } })
  })
  afterEach(() => { cleanup(); vi.useRealTimers() })

  it('shows the tasks on the clock; "Add to today" creates one once-schedule per task, "Repeat" creates daily ones', async () => {
    render(<PlanActions tasks={[t('Check repo', 30, 1, { reason: 'famous today' }), t('Write post', 45, 2)]} />)
    await waitFor(() => expect(screen.getAllByTestId('plan-task')).toHaveLength(2))
    expect(screen.getAllByTestId('plan-task')[0]!.textContent).toContain('Check repo')
    expect(schedulesAdd).not.toHaveBeenCalled() // nothing is added by itself
    fireEvent.click(screen.getByTestId('plan-add-today'))
    await waitFor(() => expect(schedulesAdd).toHaveBeenCalledTimes(5))
    expect(schedulesAdd.mock.calls[0]![0]).toMatchObject({ cardId: 'c1', title: 'Check repo', cadence: { type: 'once', at: '2026-11-29T09:00' } })
    expect(schedulesAdd.mock.calls[1]![0].cadence).toEqual({ type: 'once', at: '2026-11-29T09:40' })
    await waitFor(() => expect(screen.getByTestId('plan-note').textContent).toContain('2 task(s) added'))
    // review reminders every 3 hours for the rest of the day (it is 08:00 in this test)
    expect(schedulesAdd.mock.calls.slice(2).map((c) => [c[0].title, c[0].cadence.at])).toEqual([["Review today's plan", '2026-11-29T12:00'], ["Review today's plan", '2026-11-29T15:00'], ["Review today's plan", '2026-11-29T18:00']])
    expect(screen.getByTestId('plan-note').textContent).toContain('3 plan review reminder(s)')
  })
  it('tasks are placed after what is already scheduled today', async () => {
    schedulesList.mockResolvedValue({ ok: true, value: [{ id: 'x', cardId: 'c1', title: 'Standup', cadence: { type: 'once', at: '2026-11-29T09:00' }, enabled: true, createdAt: '' }] })
    render(<PlanActions tasks={[t('Deep work', 60, 1)]} />)
    await waitFor(() => expect(screen.getByTestId('plan-task').textContent).toContain('09:40'))
  })
  it('a Goals job whose reply ends with a json block shows the plan actions and hides the block', async () => {
    askEngine.mockResolvedValue({ ok: true, value: '**Goal** earn\n```json\n[{"title":"Find one buyer","minutes":45,"priority":1}]\n```' })
    localStorage.setItem('cosmic:engine:l6:plan', 'agy')
    function Harness(): React.JSX.Element {
      const [mode, setMode] = useState<ChatMode>('normal')
      return (<><ModeSwitch mode={mode} onChange={(m) => { setMode(m); useCardChatControls.getState().setEntry('l6:plan', { mode: m }) }} /><RightSidebarControls scope="planet" id="l6:plan" title="Plan" /><ScopeAgentChat scope="planet" id="l6:plan" title="Plan" session="p1" mode={mode} /></>)
    }
    render(<Harness />)
    fireEvent.click(screen.getByTestId('mode-goals'))
    const box = screen.getByLabelText('Ask AGY'); fireEvent.change(box, { target: { value: 'earn my first sale' } }); fireEvent.submit(box.closest('form')!)
    await waitFor(() => expect(screen.getByTestId('plan-actions')).toBeTruthy())
    expect(document.body.textContent).not.toContain('```json'); expect(document.body.textContent).toContain('Find one buyer')
  })
})
