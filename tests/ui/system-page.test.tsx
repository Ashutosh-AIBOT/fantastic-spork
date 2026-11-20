// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SystemPage } from '../../src/cards-collection/freelancer/renderer/system/SystemPage'
import { SystemNav } from '../../src/renderer/src/components/browser/nav-mode/SystemNav'
import { SystemButton } from '../../src/renderer/src/components/browser/nav-mode/SystemButton'
import { useSystemUi } from '../../src/renderer/src/lib/system-ui'

const card = { id: 'sys-003-news', name: 'Physics · News and magazines', domain: 3, domainName: 'Physics', section: 'News and magazines', sites: 2 }
const tree = { user: { id: 'domains-lord', name: 'Domains-Lord', icon: '🌐', about: '', ready: true }, cards: 2, workspaces: [
  { id: 'ws-01', name: 'Universe and the Physical World', group: 1, cards: [card, { ...card, id: 'sys-003-learn', name: 'Physics · Learn', section: 'Learn' }] },
  { id: 'ws-13', name: 'Trending', group: 13, cards: [{ ...card, id: 'sys-000-ai', domain: 0, domainName: "What's Trending", section: 'AI trends', name: 'AI' }] }] }
const view = { ok: true, value: { projectId: card.id, overrides: {}, groups: {}, domains: { 3: { on: 2, total: 2 } } } }
let toggleMany: ReturnType<typeof vi.fn>

beforeEach(() => {
  toggleMany = vi.fn(async () => ({ ok: true, value: view.value }))
  ;(window as any).api = {
    collections: { systemTree: vi.fn(async () => ({ ok: true, value: tree })), scrapingView: vi.fn(async () => view), scrapingToggle: vi.fn(async () => view),
      scrapingSites: vi.fn(async () => ({ ok: true, value: [{ id: 'a', name: 'Alpha', host: 'a.org', status: 'pending', on: true }, { id: 'b', name: 'Beta', host: 'b.org', status: 'pending', on: true }] })),
      scrapingFeed: vi.fn(async () => ({ ok: true, value: { items: [{ title: 'Dark matter map', url: 'https://x.org', site: 'Alpha', siteId: 'a', domain: 3, at: '2026-11-20T00:00:00Z', isNew: true }], total: 1, newToday: 1, followed: 2 } })), scrapingAsk: vi.fn(async () => ({ ok: true, value: 'ok' })), scrapingLinks: vi.fn() },
    websiteScrapers: { scopeStatus: vi.fn(async () => ({ ok: true, value: { on: 0, total: 2 } })), toggleMany }
  }
})
afterEach(() => { cleanup(); useSystemUi.setState({ open: false, active: false, ws: 0, domain: null, card: null }) })

describe('System page', () => {
  it('shows Domains-Lord with 13 workspaces (here 2) and the cards of the first, grouped by domain; World Leaders is coming', async () => {
    render(<SystemPage />)
    const cards = await screen.findByTestId('workspace-cards')
    expect(screen.getByText(/World Leaders \(coming soon\)/)).toBeTruthy()
    expect(within(cards).getByRole('heading', { name: /^Physics/ })).toBeTruthy(); expect(screen.getByTestId('card-sys-003-news')).toBeTruthy()
    fireEvent.click(screen.getByTestId('workspace-13'))
    expect(await screen.findByTestId('card-sys-000-ai')).toBeTruthy()
  })
  it('opens a card with a fixed Dashboard, Agent and its websites (all on) and a read-them button', async () => {
    render(<SystemPage />)
    fireEvent.click(within(await screen.findByTestId('card-sys-003-news')).getByRole('button'))
    expect(await screen.findByText('Dark matter map')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Agent/ })); expect(await screen.findByLabelText('Ask about what you follow')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Add Power/ }))
    expect(await screen.findByTestId('site-a')).toBeTruthy(); expect(screen.getByLabelText('Alpha follow').getAttribute('aria-checked')).toBe('true')
    fireEvent.click(await screen.findByRole('button', { name: 'Read these websites' }))
    await waitFor(() => expect(toggleMany).toHaveBeenCalledWith(['a', 'b'], true))
    expect(screen.queryByRole('button', { name: /rename|delete/i })).toBeNull()
  })
})

describe('System button', () => {
  it('lists the system users, with no way to create one; Domains-Lord opens the page', () => {
    render(<SystemButton />)
    expect(screen.queryByText(/Create account/)).toBeNull()
    expect((screen.getByTestId('system-user-world-leaders') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByTestId('system-user-domains-lord'))
    expect(useSystemUi.getState().active).toBe(true)
  })
})

describe('System navbar', () => {
  it('shows Working Space (13 workspaces), a fixed Profile and Card dropdowns; picking a card sets it for the main area', async () => {
    render(<SystemNav />)
    expect((await screen.findByTestId('system-ws')).textContent).toContain('Universe')
    expect(screen.getByTestId('system-profile').textContent).toContain('Domains-Lord')
    for (const t of ['system-mode', 'system-domain', 'system-type']) expect(screen.getByTestId(t)).toBeTruthy()
    fireEvent.click(screen.getByTestId('system-ws')); fireEvent.click(screen.getByTestId('system-ws-13'))
    expect(useSystemUi.getState().ws).toBe(1); expect(useSystemUi.getState().open).toBe(false)
    fireEvent.click(screen.getByTestId('system-card')); fireEvent.click(screen.getByTestId('system-card-sys-000-ai'))
    expect(useSystemUi.getState().card?.id).toBe('sys-000-ai'); expect(useSystemUi.getState().open).toBe(false)
  })
})
