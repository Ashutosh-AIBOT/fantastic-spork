// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardActivityPage } from '../../src/renderer/src/components/smart-ai/person/CardActivityPage'

const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
let read: ReturnType<typeof vi.fn>
beforeEach(() => {
  read = vi.fn(async (q: { cardId: string; kinds?: string[] }) => ok(q.cardId === 'L6:earth' ? [{ t: 1, kind: 'open', cardId: 'L6:earth', level: 'L6', detail: 'earth' }] : [
    { t: 1, kind: 'click', cardId: 'vp-a', level: 'L12', target: { text: 'Send' }, x: 4, y: 5 },
    { t: 2, kind: 'key', cardId: 'vp-a', level: 'L12', key: 'Ctrl+K' }
  ].filter((e) => !q.kinds?.length || q.kinds.includes(e.kind))))
  ;(window as unknown as { api: unknown }).api = { collections: { activityCards: vi.fn(async () => ok([{ cardId: 'vp-a', days: ['2026-11-26'], lastAt: 2, events: 2 }, { cardId: 'L6:earth', days: ['2026-11-25'], lastAt: 1, events: 1 }])), activityRead: read } }
})
afterEach(cleanup)

describe('Command Center → Card Activity', () => {
  it('lists cards, shows the newest events first, filters by kind, and switches card', async () => {
    render(<CardActivityPage />)
    await act(async () => undefined)
    expect(screen.getByTestId('activity-cards').textContent).toContain('2 events · 1 day(s)')
    expect(screen.getByTestId('activity-events').textContent).toMatch(/Ctrl\+K.*Send @ 4,5/)
    await act(async () => { fireEvent.click(screen.getByTestId('kind-click')) })
    expect(read).toHaveBeenLastCalledWith({ cardId: 'vp-a', kinds: ['click'], limit: 1000 })
    expect(screen.getByTestId('activity-events').textContent).not.toContain('Ctrl+K')
    await act(async () => { fireEvent.click(screen.getByTestId('activity-card-L6:earth')) })
    expect(screen.getByTestId('activity-events').textContent).toContain('earth')
  })
})
