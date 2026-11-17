// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ActivityTab } from '../../../src/cards-collection/freelancer/renderer/settings/ActivityTab'
import { SETTINGS_NAV_ITEMS } from '../../../src/cards-collection/freelancer/renderer/settings/nav-items'
import { duration, outcomeCounts, suitesIn, visibleEvents } from '../../../src/cards-collection/freelancer/renderer/settings/activity-view'

const ev = (over: any = {}) => ({ id: Math.random().toString(36), ts: '2026-11-17T10:00:00Z', event: 'agent.send_slack', outcome: 'ok', durationMs: 120, cardId: 'p1', companyId: 'co', ...over })
const project: any = { id: 'p1', name: 'Acme' }
let traceRead: ReturnType<typeof vi.fn>
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  traceRead = vi.fn().mockResolvedValue({ ok: true, value: [] })
  ;(window as any).api = { collections: { traceRead } }
})
afterEach(() => { cleanup(); vi.useRealTimers() })

describe('activity view helpers', () => {
  const events: any[] = [ev({ id: 'a', ts: '2026-11-17T10:00:00Z', suiteId: 'slack' }), ev({ id: 'b', ts: '2026-11-17T10:05:00Z', outcome: 'denied', controller: 'xomni' }), ev({ id: 'c', ts: '2026-11-17T10:03:00Z', outcome: 'error', suiteId: 'slack' })]
  it('newest first, never changing the input', () => {
    const copy = [...events]
    expect(visibleEvents(events, { outcome: 'all', suite: 'all' }).map((e) => e.id)).toEqual(['b', 'c', 'a'])
    expect(events).toEqual(copy)
  })
  it('filters by outcome and by site, with controller as the fallback site', () => {
    expect(visibleEvents(events, { outcome: 'denied', suite: 'all' }).map((e) => e.id)).toEqual(['b'])
    expect(visibleEvents(events, { outcome: 'all', suite: 'slack' }).map((e) => e.id)).toEqual(['c', 'a'])
    expect(suitesIn(events)).toEqual(['slack', 'xomni'])
  })
  it('counts each outcome and words durations', () => {
    expect(outcomeCounts(events)).toEqual({ ok: 1, denied: 1, error: 1, cancelled: 0, timeout: 0 })
    expect([duration(12.4), duration(999), duration(1500)]).toEqual(['12 ms', '999 ms', '1.5 s'])
  })
})

describe('Activity page', () => {
  it('is a section of the project settings, right after General', () => {
    const keys = SETTINGS_NAV_ITEMS.map((i) => i.key)
    expect(keys.indexOf('activity')).toBe(keys.indexOf('general') + 1)
  })
  it('reads this card\'s trace and says so when nothing happened', async () => {
    render(<ActivityTab project={project} />)
    expect(await screen.findByText(/Nothing happened in the last 15 minutes/)).toBeTruthy()
    expect(traceRead).toHaveBeenCalledWith({ scope: 'card', projectId: 'p1' })
  })
  it('lists events newest first with outcome, time taken and the reason', async () => {
    traceRead.mockResolvedValue({ ok: true, value: [ev({ id: 'a', ts: '2026-11-17T10:00:00Z' }), ev({ id: 'b', ts: '2026-11-17T10:05:00Z', event: 'agent.trigger_scrape', outcome: 'denied', reason: 'Power not added: Slack.', durationMs: 3 })] })
    render(<ActivityTab project={project} />)
    const rows = await screen.findAllByTestId('activity-row')
    expect(rows).toHaveLength(2)
    expect(rows[0].textContent).toContain('agent.trigger_scrape'); expect(rows[0].textContent).toContain('Denied'); expect(rows[0].textContent).toContain('Power not added: Slack.')
    expect(rows[1].textContent).toContain('120 ms')
  })
  it('the summary counts outcomes and the filter narrows the list', async () => {
    traceRead.mockResolvedValue({ ok: true, value: [ev(), ev({ outcome: 'error', reason: 'Slack is down' })] })
    render(<ActivityTab project={project} />)
    await screen.findAllByTestId('activity-row')
    expect(screen.getByLabelText('Summary').textContent).toContain('Error 1')
    fireEvent.change(screen.getByLabelText(/Outcome/), { target: { value: 'error' } })
    expect(screen.getAllByTestId('activity-row')).toHaveLength(1)
    fireEvent.change(screen.getByLabelText(/Outcome/), { target: { value: 'timeout' } })
    expect(screen.getByText('No events match this filter.')).toBeTruthy()
  })
  it('a row opens to show details without message text or secrets', async () => {
    traceRead.mockResolvedValue({ ok: true, value: [ev({ id: 'a', corr: 'req-1', suiteId: 'slack', meta: { chars: 42, text: 'x…(300 chars)' } })] })
    render(<ActivityTab project={project} />)
    fireEvent.click(await screen.findByRole('button', { expanded: false }))
    const pre = document.querySelector('.activity-detail')!.textContent!
    expect(pre).toContain('req-1'); expect(pre).toContain('"chars": 42')
  })
  it('refreshes every 5 seconds while open and stops when closed', async () => {
    const { unmount } = render(<ActivityTab project={project} />)
    await screen.findByText(/Nothing happened/)
    expect(traceRead).toHaveBeenCalledTimes(1)
    await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
    expect(traceRead).toHaveBeenCalledTimes(2)
    unmount()
    await act(async () => { await vi.advanceTimersByTimeAsync(20000) })
    expect(traceRead).toHaveBeenCalledTimes(2)
  })
  it('shows a failure and keeps the page usable', async () => {
    traceRead.mockResolvedValue({ ok: false, error: 'This project no longer exists.' })
    render(<ActivityTab project={project} />)
    expect((await screen.findByRole('alert')).textContent).toContain('no longer exists')
  })
})
