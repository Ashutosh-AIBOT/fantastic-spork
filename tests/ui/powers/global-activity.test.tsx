// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GlobalActivity } from '../../../src/cards-collection/freelancer/renderer/GlobalActivity'
import { GLOBAL_NAV_ITEMS } from '../../../src/cards-collection/freelancer/renderer/global-settings-nav'

const ev = (over: any = {}) => ({ id: Math.random().toString(36), ts: '2026-11-17T10:00:00Z', event: 'slack.send_message', outcome: 'ok', durationMs: 20, ...over })
let traceRead: ReturnType<typeof vi.fn>, list: ReturnType<typeof vi.fn>
beforeEach(() => {
  traceRead = vi.fn().mockResolvedValue({ ok: true, value: [] })
  list = vi.fn().mockResolvedValue([{ id: 'co_a', name: 'Acme' }])
  ;(window as any).api = { collections: { traceRead }, company: { list } }
})
afterEach(cleanup)

describe('Global Settings > Agent Activity', () => {
  it('is listed after App Logs and nothing else was dropped', () => {
    const keys = GLOBAL_NAV_ITEMS.map((i) => i.key)
    expect(keys.indexOf('activity')).toBe(keys.indexOf('logs') + 1)
    expect(keys).toEqual(['general', 'dashboard', 'advance', 'card-defaults', 'base-cards', 'domain-scrapers', 'sidebar', 'mascot', 'ai', 'accounts', 'logs', 'activity', 'scrape-logs', 'maintenance'])
  })
  it('reads the global trace of the only working space, with no picker', async () => {
    render(<GlobalActivity />)
    await screen.findByText(/Nothing happened in the last 15 minutes/)
    expect(traceRead).toHaveBeenCalledWith({ scope: 'global', companyId: 'co_a' })
    expect(screen.queryByLabelText('Working Space')).toBeNull()
  })
  it('with several working spaces shows a picker and reads only the chosen working space', async () => {
    list.mockResolvedValue([{ id: 'co_a', name: 'Acme' }, { id: 'co_b', name: 'Beta' }])
    traceRead.mockImplementation(async (r: any) => ({ ok: true, value: [ev({ reason: `for ${r.companyId}` })] }))
    render(<GlobalActivity />)
    expect(await screen.findByText('for co_a')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Working Space'), { target: { value: 'co_b' } })
    expect(await screen.findByText('for co_b')).toBeTruthy()
    expect(screen.queryByText('for co_a')).toBeNull()
    expect(traceRead).toHaveBeenLastCalledWith({ scope: 'global', companyId: 'co_b' })
  })
  it('shows Loading, not an empty message, until the working space is known', async () => {
    let finish!: (v: unknown) => void
    list.mockReturnValue(new Promise((r) => { finish = r }))
    render(<GlobalActivity />)
    expect(screen.getByRole('status').textContent).toContain('Loading')
    expect(screen.queryByText(/Nothing happened/)).toBeNull()
    finish([{ id: 'co_a', name: 'Acme' }])
    expect(await screen.findByText(/Nothing happened/)).toBeTruthy()
  })
  it('with no working space yet it asks nothing from the trace and says what to do', async () => {
    list.mockResolvedValue([])
    render(<GlobalActivity />)
    expect(await screen.findByText(/Create a working space/)).toBeTruthy()
    expect(screen.queryByText(/Nothing happened/)).toBeNull()
    expect(traceRead).not.toHaveBeenCalled()
  })
  it('shows why the working space list failed', async () => {
    list.mockRejectedValue(new Error('storage unavailable'))
    render(<GlobalActivity />)
    expect((await screen.findByRole('alert')).textContent).toContain('storage unavailable')
  })
  it('shows a trace failure without losing the page', async () => {
    traceRead.mockResolvedValue({ ok: false, error: 'Choose a card, or a working space for the global view.' })
    render(<GlobalActivity />)
    await waitFor(() => expect(screen.getAllByRole('alert').some((a) => a.textContent?.includes('Choose a card'))).toBe(true))
  })
})
