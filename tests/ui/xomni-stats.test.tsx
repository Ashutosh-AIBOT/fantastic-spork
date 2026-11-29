// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { XomniStatsPage, humanByDay } from '../../src/renderer/src/components/smart-ai/stats/XomniStatsPage'
import { CardCommonPage, isCommonTab } from '../../src/renderer/src/components/smart-ai'
import { buildSmartAiGroup } from '../../src/renderer/src/components/cards/LevelCardSidebar'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'
import { dayOf, measure, recordTurn, summarize, listMetrics } from '../../src/renderer/src/lib/metrics/xomni-metrics'

const NOW = new Date(2026, 10, 29, 12, 0).getTime()
beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(NOW)
  Object.assign(window, { api: { collections: { activityRead: vi.fn().mockResolvedValue({ ok: true, value: [{ t: NOW - 3600_000 }, { t: NOW - 3000_000 }, { t: NOW - 86_400_000 }] }) } } })
  useCurrentCard.setState({ ctx: { cardId: 'c1', level: 'L11', label: 'Profile Home' } })
})
afterEach(() => { cleanup(); vi.useRealTimers() })

import { DailyRhythm } from '../../src/renderer/src/components/smart-ai/stats/DailyRhythm'
import { RHYTHM, rhythmMissing } from '../../src/renderer/src/lib/planner/rhythm'
import { AnalysisSection } from '../../src/renderer/src/components/smart-ai/stats/AnalysisSection'

describe('Xomni stats: what Xomni did and what the person did, day by day', () => {
  it('measure() records agent, mode, time and outcome; failures and empty answers are counted apart', async () => {
    let t = 0; const now = (): number => (t += 2000)
    await measure({ cardId: 'c1', mode: 'normal', engine: 'agy' }, async () => ({ ok: true as const, v: 'hello' }), (r) => r.v, now)
    await measure({ cardId: 'c1', mode: 'goals', engine: 'hermes' }, async () => ({ ok: true as const, v: '  ' }), (r) => r.v, now)
    await measure({ cardId: 'c1', mode: 'system', engine: 'claude' }, async () => ({ ok: false as const }), () => '', now)
    await expect(measure({ cardId: 'c1', mode: 'normal', engine: 'xomni' }, async () => { throw new Error('x') }, () => '', now)).rejects.toThrow()
    const m = listMetrics()
    expect(m.map((x) => [x.engine, x.ok, x.empty, x.ms])).toEqual([['agy', true, false, 2000], ['hermes', true, true, 2000], ['claude', false, false, 2000], ['xomni', false, false, 2000]])
  })
  it('summarize: days oldest first (zeros included), per card or all', () => {
    recordTurn({ t: NOW, cardId: 'c1', mode: 'normal', engine: 'agy', ms: 4000, ok: true, empty: false, chars: 10 })
    recordTurn({ t: NOW, cardId: 'c2', mode: 'goals', engine: 'hermes', ms: 2000, ok: false, empty: false, chars: 0 })
    const one = summarize(listMetrics(), 3, NOW, 'c1'); const all = summarize(listMetrics(), 3, NOW)
    expect(one.map((d) => d.turns)).toEqual([0, 0, 1]); expect(all.at(-1)).toMatchObject({ turns: 2, ok: 1, failed: 1, byEngine: { agy: 1, hermes: 1 } })
    expect(one.at(-1)!.day).toBe(dayOf(NOW))
  })
  it('humanByDay counts actions and distinct active hours per day', () => {
    const r = humanByDay([{ t: NOW }, { t: NOW + 60_000 }, { t: NOW - 7200_000 }], [dayOf(NOW)])
    expect(r[dayOf(NOW)]).toEqual({ actions: 3, hours: 2 })
  })
  it('the page shows both sides, switches range and scope, and is reachable from every card\'s Smart AI group', async () => {
    recordTurn({ t: NOW - 1000, cardId: 'c1', mode: 'normal', engine: 'agy', ms: 3000, ok: true, empty: false, chars: 50 })
    recordTurn({ t: NOW - 1000, cardId: 'other', mode: 'system', engine: 'hermes', ms: 1000, ok: true, empty: false, chars: 5 })
    render(<XomniStatsPage />)
    expect(screen.getByText('What Xomni did')).toBeTruthy(); expect(screen.getByText(/What you did/)).toBeTruthy()
    await waitFor(() => expect(screen.getAllByTestId('xs-day')[0]!.textContent).toContain('3')) // today: 2 actions + ... shown in the table
    expect(screen.getAllByTestId('xs-day')).toHaveLength(7)
    fireEvent.click(screen.getByTestId('xs-range-30')); expect(screen.getAllByTestId('xs-day')).toHaveLength(30)
    fireEvent.click(screen.getByTestId('xs-scope-all'))
    expect(document.body.textContent).toContain('Hermes')
    expect(screen.getAllByTestId('xs-analysis').length).toBeGreaterThan(0); expect(screen.getAllByTestId('xs-period')).toHaveLength(2)
    expect(isCommonTab('card-xomni-stats')).toBe(true)
    render(<CardCommonPage tab="card-xomni-stats" />)
    expect(screen.getAllByTestId('xomni-stats').length).toBeGreaterThan(1)
    expect(buildSmartAiGroup('xomni', () => undefined).items.map((i) => i.id)).toContain('card-xomni-stats')
  })
  it('G4: an improvement can be proposed as a code ticket with the measured evidence; it is only proposed, never run', async () => {
    const act = vi.fn().mockResolvedValue({ ok: true, value: {} })
    Object.assign((window as unknown as { api: { collections: Record<string, unknown> } }).api.collections, { agentLaneAct: act, schedulesList: vi.fn().mockResolvedValue({ ok: true, value: [] }) })
    const day = { day: dayOf(NOW), turns: 10, ok: 5, failed: 3, empty: 2, avgSec: 30, chars: 0, byEngine: { agy: 10 }, byMode: {} }
    render(<AnalysisSection days={[day]} />)
    const buttons = await screen.findAllByTestId('xs-propose'); expect(buttons.length).toBeGreaterThan(1)
    fireEvent.click(buttons[0]!)
    await waitFor(() => expect(act).toHaveBeenCalledTimes(1))
    expect(act.mock.calls[0]![0]).toMatchObject({ action: 'propose', evidence: expect.stringContaining('10 question(s)') }); expect(act.mock.calls.every((c) => c[0].action === 'propose')).toBe(true)
    await waitFor(() => expect(screen.getAllByTestId('xs-proposed')).toHaveLength(1))
  })
  it('the daily rhythm: five reminders, only the missing ones are added, and it says when it is on', async () => {
    expect(RHYTHM.map((i) => i.time)).toEqual(['08:00', '12:00', '15:00', '18:00', '21:00'])
    expect(rhythmMissing([{ title: 'Rhythm · Plan my day', cadence: { type: 'daily', time: '08:00' } }, { title: 'Rhythm · Plan my day', cadence: { type: 'once' } }]).map((i) => i.key)).toEqual(['review-1', 'review-2', 'review-3', 'analysis'])
    const add = vi.fn().mockResolvedValue({ ok: true, value: {} })
    const list = vi.fn().mockResolvedValue({ ok: true, value: [{ title: 'Rhythm · Plan my day', cadence: { type: 'daily', time: '08:00' } }] })
    Object.assign((window as unknown as { api: { collections: Record<string, unknown> } }).api.collections, { schedulesAdd: add, schedulesList: list })
    render(<DailyRhythm />)
    fireEvent.click(await screen.findByTestId('xs-rhythm-add'))
    await waitFor(() => expect(add).toHaveBeenCalledTimes(4))
    expect(add.mock.calls.map((c) => c[0].cadence)).toEqual([{ type: 'daily', time: '12:00' }, { type: 'daily', time: '15:00' }, { type: 'daily', time: '18:00' }, { type: 'daily', time: '21:00' }])
    expect((await screen.findByTestId('xs-rhythm-note')).textContent).toContain('4 daily reminder(s)')
    cleanup(); list.mockResolvedValue({ ok: true, value: RHYTHM.map((i) => ({ title: i.title, cadence: { type: 'daily', time: i.time } })) })
    render(<DailyRhythm />); expect(await screen.findByTestId('xs-rhythm-on')).toBeTruthy()
  })
})
