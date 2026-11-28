// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardTodayStrip } from '../../src/renderer/src/components/smart-ai'
import { nextSchedule } from '../../src/renderer/src/components/smart-ai/card-common/CardTodayStrip'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { installFakeApi } from '../contract/fake-api'

type Api = { collections: Record<string, unknown> }
const api = (): Api => (window as unknown as { api: Api }).api
const sched = (title: string, time: string, enabled = true) => ({ id: title, cardId: 'c', title, cadence: { type: 'daily', time }, enabled, createdAt: '2026-01-01T00:00:00Z' })

beforeEach(() => {
  installFakeApi()
  api().collections.cardControlApprovals = vi.fn(async () => ({ ok: true, value: { pending: [{ id: 'a', personId: 'vp-person-ashutosh', args: {}, tool: 't', title: 't', caller: 'x', requestedAt: '', expiresAt: '' }], history: [] } }))
  api().collections.schedulesList = vi.fn(async () => ({ ok: true, value: [sched('Water plants', '23:59')] }))
  api().collections.schedulesSystem = vi.fn(async () => ({ ok: true, value: [] }))
  api().collections.activityRead = vi.fn(async () => ({ ok: true, value: [{ t: 1, kind: 'error' }] }))
  api().collections.laptopMorningReport = vi.fn(async () => ({ ok: true, value: { verdict: { allGood: true, headline: 'All good — 0 new findings' } } }))
  useCurrentCard.setState({ ctx: { cardId: 'L1:the-void', level: 'L1', label: 'The Void', path: [{ level: 'L1', id: 'L1:the-void', name: 'The Void' }] } })
  useSpecialCardUi.setState({ activeKind: 'cosmos', activeTab: 'dashboard' })
})
afterEach(cleanup)

describe('P17 Today strip', () => {
  it('on the Dashboard: next schedule, requests waiting, errors today, and the morning verdict on The Void', async () => {
    render(<CardTodayStrip />)
    expect((await screen.findByText(/Water plants/)).textContent).toContain('Water plants')
    await screen.findByText(/1 waiting for you/)
    expect(screen.getByTestId('today-pending').textContent).toContain('1 waiting for you')
    await screen.findByText(/1 error\(s\) today/)
    expect((await screen.findByTestId('today-morning')).textContent).toContain('All good')
  })
  it('nothing to report → no strip at all (no "no schedules / nothing waiting / no errors" chips)', async () => {
    api().collections.cardControlApprovals = vi.fn(async () => ({ ok: true, value: { pending: [], history: [] } }))
    api().collections.schedulesList = vi.fn(async () => ({ ok: true, value: [] }))
    api().collections.activityRead = vi.fn(async () => ({ ok: true, value: [] }))
    api().collections.laptopMorningReport = vi.fn(async () => ({ ok: true, value: {} }))
    render(<CardTodayStrip />)
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByTestId('card-today-strip')).toBeNull()
    expect(document.body.textContent).not.toMatch(/no schedules|nothing waiting|no errors today/)
  })
  it('hidden on every other page of the card', () => {
    useSpecialCardUi.setState({ activeKind: 'cosmos', activeTab: 'card-logs' })
    render(<CardTodayStrip />)
    expect(screen.queryByTestId('card-today-strip')).toBeNull()
  })
  it('next schedule is the soonest enabled one', () => {
    const now = new Date(2026, 10, 27, 10, 0)
    expect(nextSchedule([sched('Late', '22:00') as never, sched('Soon', '11:00') as never, sched('Off', '10:30', false) as never], now)?.title).toBe('Soon')
    expect(nextSchedule([], now)).toBeNull()
  })
})
