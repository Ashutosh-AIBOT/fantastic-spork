// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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
      scrapingSites: vi.fn(async () => ({ ok: true, value: [{ id: 'a', name: 'Alpha', host: 'a.org', status: 'pending', on: true }, { id: 'b', name: 'Beta', host: 'b.org', status: 'pending', on: true }, { id: 'c', name: 'Gamma Tool', host: 'c.org', status: 'blocked', on: false, reason: 'Blocked: robots.txt disallows all automated reading.' }, { id: 'a2', name: 'Alpha Two', host: 'a.org', status: 'pending', on: true }] })),
      scrapingFeed: vi.fn(async () => ({ ok: true, value: { items: [{ title: 'Dark matter map', url: 'https://x.org', site: 'Alpha', siteId: 'a', domain: 3, at: '2026-11-20T00:00:00Z', isNew: true }], total: 1, newToday: 1, followed: 2 } })), scrapingAsk: vi.fn(async () => ({ ok: true, value: 'ok' })), scrapingLinks: vi.fn() },
    websiteScrapers: { contact: vi.fn(async () => ({ ok: true, value: { url: 'https://scrapers.test/contact', ok: true, source: 'setting' } })), readNow: vi.fn(async (ids: string[]) => ({ ok: true, value: ids.length })), items: vi.fn(async (h: string) => ({ ok: true, value: h === 'a.org' ? [{ title: 'Dark matter map', url: 'https://x.org/1', publishedAt: '2026-11-21T00:00:00Z', fetchedAt: '2026-11-21T00:00:00Z', snippet: '', rank: 1, metric: { label: 'searches', value: '10000+' }, tag: 'US' }, { title: 'Quasar news', url: 'https://x.org/2', publishedAt: '2026-11-21T00:00:00Z', fetchedAt: '2026-11-21T00:00:00Z', snippet: '', rank: 2, metric: { label: 'searches', value: '5000+' }, tag: 'US' }, { title: 'Old list item', url: 'https://x.org/0', publishedAt: '2026-11-20T00:00:00Z', fetchedAt: '2026-11-20T00:00:00Z', snippet: '', rank: 1, tag: 'US' }] : h === 'b.org' ? [{ title: 'A plain article', url: 'https://b.org/1', publishedAt: '2026-11-19T00:00:00Z', fetchedAt: '2026-11-19T00:00:00Z', snippet: '' }] : [] })), cardStats: vi.fn(async () => ({ ok: true, value: { a: { total: 7, new7d: [2, 0, 1, 0, 0, 0, 0], day: '2026-11-21', lastNewAt: Date.now() - 3_600_000, lastRunAt: Date.now() - 60_000, rung: 'feed', health: 'healthy' }, b: { total: 3, new7d: [0, 0, 0, 0, 0, 0, 1], day: '2026-11-21', lastNewAt: Date.now() - 6 * 86_400_000, lastRunAt: Date.now() - 600_000, rung: 'listing', health: 'blocked' } } })), scopeStatus: vi.fn(async () => ({ ok: true, value: { on: 0, total: 2 } })), toggleMany }
  }
})
afterEach(cleanup)

describe('Domain Scrapper content', () => {
  it('reads the domain from the card id', () => { expect(domainOfCard('sys-003-news')).toBe(3); expect(domainOfCard('sys-000-ai')).toBe(0) })
  it('dashboard: its domain, what is new and a tile for each website; no on/off switches (those are in Add Power)', async () => {
    render(<DomainScrapperContent project={project} openGroup="dash" />)
    expect(await screen.findByText('Dark matter map')).toBeTruthy(); expect(await screen.findByTestId('tile-a.org')).toBeTruthy()
    expect(screen.queryByLabelText('Alpha follow')).toBeNull(); expect(screen.queryByTestId('site-list')).toBeNull(); expect(screen.queryByTestId('read-control')).toBeNull()
    expect(screen.queryByRole('button', { name: /rename|delete|Read these websites/i })).toBeNull()
  })
  it('the settings page of the card points to Add Power for the switches', async () => {
    render(<DomainScrapperContent project={project} openGroup="settings" />)
    expect((await screen.findByTestId('switches-in-add-power')).textContent).toContain('Add Power'); expect(screen.queryByTestId('site-list')).toBeNull()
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
  it('dashboard numbers: websites on, stored, new today and in 7 days, health counts', async () => {
    render(<DomainScrapperContent project={project} openGroup="dash" />)
    await waitFor(() => expect(screen.getByTestId('num-total').textContent).toBe('10'))
    expect(screen.getByTestId('num-on').textContent).toBe('3 of 3') // the blocked website is not counted; expect(screen.getByTestId('num-today').textContent).toBe('2')
    expect(screen.getByTestId('num-health').textContent).toContain('1 healthy'); expect(screen.getByTestId('num-health').textContent).toContain('1 blocked')
  })
  it('boards: the ranking of a website in its own order with its numbers (newest day only), and the newest articles; no sites are named in code', async () => {
    render(<DomainScrapperContent project={project} openGroup="dash" />)
    const board = await screen.findByTestId('board-a.org-US'); const rows = within(board).getAllByTestId('board-row')
    expect(rows.map((r) => r.textContent)).toEqual([expect.stringContaining('Dark matter map'), expect.stringContaining('Quasar news')]); expect(rows[0].textContent).toContain('10000+ searches'); expect(board.textContent).not.toContain('Old list item')
    expect(board.textContent).toContain('Alpha · the US'); expect(within(screen.getByTestId('board-latest')).getByText('A plain article')).toBeTruthy()
  })
  it('a tile for each website (pages of one website share it): state, numbers, latest titles; a blocked one says why and has no Run now', async () => {
    render(<DomainScrapperContent project={project} openGroup="dash" />)
    const alpha = await screen.findByTestId('tile-a.org'); expect(alpha.textContent).toContain('+1 more pages'); expect(alpha.textContent).toContain('7 stored'); expect(await within(alpha).findByText('Dark matter map')).toBeTruthy()
    const gamma = screen.getByTestId('tile-c.org'); expect(gamma.textContent).toContain('Blocked'); expect(screen.getByTestId('reason-c.org').textContent).toContain('robots.txt'); expect(screen.queryByTestId('run-c.org')).toBeNull()
    fireEvent.click(within(alpha).getByTestId('run-a.org')); await waitFor(() => expect((window as any).api.websiteScrapers.readNow).toHaveBeenCalledWith(['a.org']))
  })
  it('Read all now reads the websites that can be read (not the blocked one) and shows how far it is', async () => {
    render(<DomainScrapperContent project={project} openGroup="dash" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Read all 2 now' }))
    await waitFor(() => expect((window as any).api.websiteScrapers.readNow).toHaveBeenCalledWith(['a.org', 'b.org']))
    expect((await screen.findByTestId('read-progress')).textContent).toContain('of 2 read')
  })
  it('the box for the contact address is on the card until one is saved, then it goes away; the title says which trending this card is about', async () => {
    ;(window as any).api.websiteScrapers.contact = vi.fn(async () => ({ ok: true, value: { url: '', ok: false, source: 'none' } }))
    ;(window as any).api.websiteScrapers.setContact = vi.fn(async (url: string) => ({ ok: true, value: { url, ok: true, source: 'setting' } }))
    render(<DomainScrapperContent project={project} openGroup="dash" />)
    expect(await screen.findByTestId('contact-gate')).toBeTruthy(); expect(screen.getByTestId('trending-title').textContent).toContain('News and magazines')
    ;(window as any).api.websiteScrapers.contact = vi.fn(async () => ({ ok: true, value: { url: 'https://mine.test/c', ok: true, source: 'setting' } }))
    fireEvent.change(screen.getByLabelText('Contact address of the scrapers'), { target: { value: 'https://mine.test/c' } }); fireEvent.click(screen.getByRole('button', { name: 'Save address' }))
    await waitFor(() => expect(screen.queryByTestId('contact-gate')).toBeNull())
  })
})
