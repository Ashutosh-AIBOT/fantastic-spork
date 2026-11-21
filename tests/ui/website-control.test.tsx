// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WebsiteControlPanel } from '../../src/All-Scrapping/tester-website-scrapers/website-control/renderer'
import { websiteOfTab, suiteControlFor, WEBSITE_CONTROL } from '../../src/renderer/src/layout/platform-control'

const detail = (over: object = {}) => ({ id: 'demo-site', name: 'Demo Site', host: 'demo.example.org', url: 'https://demo.example.org', domain: 31, on: true, running: false, health: { health: 'healthy', reason: undefined }, lastRun: { at: Date.now() - 600_000, outcome: 'ok', rung: 'feed', items: 12, newItems: 3, durationMs: 800 }, nextRunAt: Date.now() + 3_600_000, itemCount: 12,
  stats: { total: 12, new7d: [3, 0, 2, 0, 0, 0, 1], day: '2026-11-21', lastNewAt: Date.now() - 600_000, lastRunAt: Date.now() - 600_000, rung: 'feed', health: 'healthy' }, learned: { feedUrl: 'https://demo.example.org/rss.xml', rung: 'feed', times: 2 }, rule: { timesPerDay: 2, windowStartHour: 6, windowEndHour: 22, from: 'default' }, adaptive: true, ...over })
const ok = <T,>(value: T) => Promise.resolve({ ok: true as const, value })
let api: Record<string, ReturnType<typeof vi.fn>>
beforeEach(() => {
  api = {
    site: vi.fn(() => ok(detail())), runs: vi.fn(() => ok([{ at: Date.now() - 600_000, outcome: 'ok', rung: 'feed', items: 12, newItems: 3, durationMs: 800 }, { at: Date.now() - 86_400_000, outcome: 'blocked', rung: null, items: 0, newItems: 0, durationMs: 90, reason: 'The site answered 403.' }])),
    items: vi.fn(() => ok([{ title: 'First story', url: 'https://demo.example.org/a', publishedAt: '2026-11-20', snippet: 'About a', fetchedAt: '2026-11-20' }])),
    run: vi.fn(() => ok(null)), scopeToggle: vi.fn(() => ok({})), setRule: vi.fn(() => ok({}))
  }
  ;(window as unknown as { api: unknown }).api = { websiteScrapers: api }
})
afterEach(() => { cleanup(); delete (window as unknown as { api?: unknown }).api })

describe('Website Control (one website)', () => {
  it('shows the numbers, health, what was learned and the counters of its options', async () => {
    render(<WebsiteControlPanel siteId="demo-site" projectName="Physics · News" />)
    await waitFor(() => expect(screen.getByTestId('wc-total').textContent).toBe('12'))
    expect(screen.getByTestId('wc-today').textContent).toBe('3'); expect(screen.getByTestId('wc-learned').textContent).toContain('https://demo.example.org/rss.xml')
    expect(screen.getAllByText(/Healthy/).length).toBeGreaterThan(0); expect(screen.getByRole('tab', { name: /Logs/ }).textContent).toContain('2')
  })
  it('Run now reads the website and reloads', async () => {
    render(<WebsiteControlPanel siteId="demo-site" />); await screen.findByTestId('wc-overview')
    fireEvent.click(screen.getByTestId('wc-run')); await waitFor(() => expect(api.run).toHaveBeenCalledWith('demo-site'))
    await waitFor(() => expect(api.site.mock.calls.length).toBeGreaterThan(1))
  })
  it('the schedule saves a rule for this website only, and goes back to the default', async () => {
    api.site.mockImplementation(() => ok(detail({ rule: { timesPerDay: 4, windowStartHour: 8, windowEndHour: 20, from: 'site' } })))
    render(<WebsiteControlPanel siteId="demo-site" />); fireEvent.click(await screen.findByRole('tab', { name: /Schedule/ }))
    fireEvent.change(screen.getByLabelText('Reads a day'), { target: { value: '6' } }); fireEvent.click(screen.getByTestId('wc-save-rule'))
    await waitFor(() => expect(api.setRule).toHaveBeenCalledWith('s:demo-site', { timesPerDay: 6, windowStartHour: 8, windowEndHour: 20 }))
    fireEvent.click(screen.getByTestId('wc-reset-rule')); await waitFor(() => expect(api.setRule).toHaveBeenLastCalledWith('s:demo-site', null))
  })
  it('the power switches this website on or off', async () => {
    render(<WebsiteControlPanel siteId="demo-site" />); fireEvent.click(await screen.findByRole('tab', { name: /Power/ }))
    fireEvent.click(screen.getByTestId('wc-power')); await waitFor(() => expect(api.scopeToggle).toHaveBeenCalledWith('s:demo-site', false))
  })
  it('the logs list every read with its reason and filter the ones that did not work; scraped items can be searched', async () => {
    render(<WebsiteControlPanel siteId="demo-site" />); fireEvent.click(await screen.findByRole('tab', { name: /Logs/ }))
    expect(screen.getAllByTestId('wc-log-row')).toHaveLength(2); expect(screen.getByText('The site answered 403.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Show'), { target: { value: 'bad' } }); expect(screen.getAllByTestId('wc-log-row')).toHaveLength(1)
    fireEvent.click(screen.getByRole('tab', { name: /Scraped/ })); expect(screen.getAllByTestId('wc-item')).toHaveLength(1)
    fireEvent.change(screen.getByLabelText('Search scraped items'), { target: { value: 'zzz' } }); expect(screen.getByText('Nothing matches.')).toBeTruthy()
  })
  it('says so when the website is not in the list', async () => {
    api.site.mockImplementation(() => ok(null)); render(<WebsiteControlPanel siteId="gone" />)
    expect(await screen.findByText('This website is not in the list.')).toBeTruthy()
  })
})

describe('the control button of a website tab', () => {
  it('a Domain Scrapper card on a website tab gets Website Control; other cards and tabs do not', () => {
    expect(websiteOfTab('domain_scraper', 'c:preset:site:demo-site')).toBe('demo-site'); expect(websiteOfTab('freelance', 'c:preset:site:demo-site')).toBeNull(); expect(websiteOfTab('domain_scraper', 'slack')).toBeNull()
    const c = suiteControlFor({ topbarMode: 'card', hasProject: true, basicActiveTab: 'c:preset:site:demo-site', websiteId: 'demo-site' })
    expect(c).toMatchObject({ kind: 'panel', siteId: 'demo-site', platform: WEBSITE_CONTROL.id, label: 'Website Control' })
    expect(suiteControlFor({ topbarMode: 'card', hasProject: true, basicActiveTab: 'c:preset:site:demo-site' })).toBeNull()
  })
})
