// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainScrapperContent, domainOfCard } from '../../src/cards-collection/freelancer/renderer/system/DomainScrapperContent'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

const project = { id: 'sys-003-news-and-magazines', name: 'Physics · News and magazines', clientName: 'Physics', cardType: 'domain_scraper', system: true } as unknown as DashboardProject
const view = { ok: true, value: { projectId: project.id, overrides: {}, groups: {}, domains: { 3: { on: 2, total: 2 } } } }
let toggleMany: ReturnType<typeof vi.fn>

beforeEach(() => {
  toggleMany = vi.fn(async () => ({ ok: true, value: view.value }))
  ;(window as any).api = {
    collections: { scrapingView: vi.fn(async () => view), scrapingToggle: vi.fn(async () => view),
      scrapingSites: vi.fn(async () => ({ ok: true, value: [{ id: 'a', name: 'Alpha', host: 'a.org', status: 'pending', on: true }, { id: 'b', name: 'Beta', host: 'b.org', status: 'pending', on: true }] })),
      scrapingFeed: vi.fn(async () => ({ ok: true, value: { items: [{ title: 'Dark matter map', url: 'https://x.org', site: 'Alpha', siteId: 'a', domain: 3, at: '2026-11-20T00:00:00Z', isNew: true }], total: 1, newToday: 1, followed: 2 } })), scrapingAsk: vi.fn(async () => ({ ok: true, value: 'ok' })), scrapingLinks: vi.fn() },
    websiteScrapers: { scopeStatus: vi.fn(async () => ({ ok: true, value: { on: 0, total: 2 } })), toggleMany }
  }
})
afterEach(cleanup)

describe('Domain Scrapper content', () => {
  it('reads the domain from the card id', () => { expect(domainOfCard('sys-003-news')).toBe(3); expect(domainOfCard('sys-000-ai')).toBe(0) })
  it('dashboard: its domain, what is new and its websites, all on, with a read-them button', async () => {
    render(<DomainScrapperContent project={project} openGroup="dash" />)
    expect(await screen.findByText('Dark matter map')).toBeTruthy()
    expect(await screen.findByTestId('site-a')).toBeTruthy(); expect(screen.getByLabelText('Alpha follow').getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByRole('button', { name: /rename|delete/i })).toBeNull()
    screen.getByRole('button', { name: 'Read these websites' }).click()
    await waitFor(() => expect(toggleMany).toHaveBeenCalledWith(['a', 'b'], true))
  })
  it('Talk to Project AI is a chat: a welcome, suggestions that ask the agent, answers with clickable items, and the conversation is kept', async () => {
    const ask = vi.fn(async (_req: { projectId: string; message: string }) => ({ ok: true, value: `1 new today, 5 stored:\n• Dark matter map (Alpha Journal) https://x.org/map` }))
    ;(window as any).api.collections.scrapingAsk = ask
    const { unmount } = render(<DomainScrapperContent project={project} openGroup="xomni" />)
    expect(await screen.findByTestId('agent-welcome')).toBeTruthy(); expect(screen.getAllByTestId('suggestion').length).toBeGreaterThan(3)
    fireEvent.click(screen.getAllByTestId('suggestion')[0])
    await waitFor(() => expect(ask).toHaveBeenCalledWith({ projectId: project.id, message: 'what is new today' }))
    expect(await screen.findByTestId('msg-user')).toBeTruthy()
    const link = await screen.findByRole('link', { name: 'Dark matter map' }); expect(link.getAttribute('href')).toBe('https://x.org/map')
    unmount(); render(<DomainScrapperContent project={project} openGroup="xomni" />)
    expect(screen.getAllByTestId('msg-agent')).toHaveLength(1) // the conversation is still there
    fireEvent.change(screen.getByLabelText('Ask about what you follow'), { target: { value: 'which sites are failing' } }); fireEvent.submit(screen.getByLabelText('Ask about what you follow').closest('form')!)
    await waitFor(() => expect(ask).toHaveBeenCalledTimes(2))
  })
})
