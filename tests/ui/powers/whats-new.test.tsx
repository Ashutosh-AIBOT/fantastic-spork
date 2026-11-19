// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AddPowerPage } from '../../../src/cards-collection/freelancer/renderer/add-power/AddPowerPage'

let feed: ReturnType<typeof vi.fn>, askFn: ReturnType<typeof vi.fn>
beforeEach(() => {
  feed = vi.fn(async () => ({ ok: true, value: { items: [{ title: 'Black hole found', url: 'https://x.org/a', site: 'arXiv', siteId: 'arxiv-org', domain: 3, at: '2026-11-19T10:00:00Z', isNew: true }], total: 9, newToday: 1, followed: 4 } }))
  askFn = vi.fn(async () => ({ ok: true, value: '1 new today' }))
  ;(window as any).api = { collections: { powersList: vi.fn().mockResolvedValue({ ok: true, value: { projectId: 'p1', gated: true, powers: [] } }), scrapingView: vi.fn(async () => ({ ok: true, value: { projectId: 'p1', overrides: {}, groups: {}, domains: {} } })), scrapingFeed: feed, scrapingAsk: askFn } }
})
afterEach(() => cleanup())

describe("Add Power: What's new", () => {
  it('shows the stored items of followed sites, with counts, search and the new-today filter', async () => {
    render(<AddPowerPage project={{ id: 'p1', name: 'A' } as any} />)
    fireEvent.click(await screen.findByRole('button', { name: "What's new" }))
    expect(await screen.findByText('1 new today · 9 stored · 4 websites followed')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Black hole found' }).getAttribute('href')).toBe('https://x.org/a')
    fireEvent.change(screen.getByLabelText('Search what is new'), { target: { value: 'hole' } })
    await waitFor(() => expect(feed).toHaveBeenLastCalledWith(expect.objectContaining({ projectId: 'p1', q: 'hole' })))
    fireEvent.click(screen.getByLabelText('New today'))
    await waitFor(() => expect(feed).toHaveBeenLastCalledWith(expect.objectContaining({ newOnly: true })))
  })
  it("asks the card's agent and shows its answer", async () => {
    render(<AddPowerPage project={{ id: 'p1', name: 'A' } as any} />)
    fireEvent.click(await screen.findByRole('button', { name: "What's new" }))
    fireEvent.change(await screen.findByLabelText('Ask about what you follow'), { target: { value: 'what is new in physics' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect((await screen.findByTestId('agent-answer')).textContent).toBe('1 new today')
    expect(askFn).toHaveBeenCalledWith({ projectId: 'p1', message: 'what is new in physics' })
  })
})
