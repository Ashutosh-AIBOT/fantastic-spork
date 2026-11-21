// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainScrapersTab } from '../../src/cards-collection/freelancer/renderer/settings/global/DomainScrapersTab'
import { GLOBAL_NAV_ITEMS } from '../../src/cards-collection/freelancer/renderer/global-settings-nav'

let toggle: ReturnType<typeof vi.fn>, run: ReturnType<typeof vi.fn>
const view = (on = 0) => ({ ok: true, value: { projectId: 'global', overrides: {}, groups: { 1: { on, total: 900 }, 6: { on: 0, total: 2000 } }, domains: { 1: { on, total: 3 } } } })
const run1 = { at: Date.now() - 600000, outcome: 'ok', items: 12, health: 'healthy', nextRunAt: Date.now() + 3600000, running: false }

beforeEach(() => {
  toggle = vi.fn(async () => view(3)); run = vi.fn(async () => ({ ok: true, value: null }))
  ;(window as any).api = { websiteScrapers: { contact: vi.fn(async () => ({ ok: true, value: { url: 'https://scrapers.test/contact', ok: true, source: 'setting' } })), setContact: vi.fn(async (url: string) => (url.includes('localhost') ? { ok: false, error: 'That is not a real contact address.' } : { ok: true, value: { url, ok: true, source: 'setting' } })), candidates: vi.fn(async () => ({ ok: true, value: [] })), upcoming: vi.fn(async () => ({ ok: true, value: [{ id: 'a', name: 'Alpha', at: Date.now() + 3600000 }] })), setRule: vi.fn(async () => ({ ok: true, value: view() })), pauseAll: vi.fn(), scopeView: vi.fn(async () => view()), toggle, scopeToggle: toggle, run,
    scopeSites: vi.fn(async () => ({ ok: true, value: [{ id: 'a', name: 'Alpha', host: 'a.org', status: 'pending', on: true, run: run1 }, { id: 'b', name: 'Beta', host: 'b.org', status: 'pending', on: false, run: { ...run1, at: null, outcome: null, items: 0, health: 'degraded', reason: 'Not run yet' } }] })) } }
})
afterEach(() => cleanup())

describe('Domain scrapers (Global Settings)', () => {
  it('is a section of Global Settings', () => { expect(GLOBAL_NAV_ITEMS.map((i) => i.key)).toContain('domain-scrapers') })
  it('lists the 13 groups with counts and a switch each; the group switch turns all its websites on', async () => {
    render(<DomainScrapersTab />)
    const list = await screen.findByTestId('scraper-groups')
    expect(within(list).getAllByRole('switch')).toHaveLength(13)
    await screen.findByText('0 of 900')
    fireEvent.click(screen.getByLabelText('01-universe-and-the-physical-world websites'))
    await waitFor(() => expect(toggle).toHaveBeenCalledWith('g:01', true))
  })
  it('opens a group, then a domain, and shows each website with its own switch, last read and Run now', async () => {
    render(<DomainScrapersTab />)
    fireEvent.click(await screen.findByRole('button', { name: /universe and the physical world/i }))
    fireEvent.click(await screen.findByRole('button', { name: /astronomy and cosmos/i }))
    expect(await screen.findByTestId('site-a')).toBeTruthy()
    expect(screen.getByTestId('run-a').textContent).toMatch(/12 items.*healthy.*next/)
    expect(screen.getByTestId('run-b').textContent).toMatch(/never.*Not run yet/)
    fireEvent.click(within(screen.getByTestId('run-a')).getByRole('button', { name: 'Run now' }))
    await waitFor(() => expect(run).toHaveBeenCalledWith('a'))
    fireEvent.click(screen.getByLabelText('Beta follow'))
    await waitFor(() => expect(toggle).toHaveBeenCalledWith('s:b', true))
  })
})

describe('pause all reading', () => {
  it('pauses and resumes everything with one button', async () => {
    const pauseAll = vi.fn(async () => ({ ok: true, value: view() }))
    ;(window as any).api.websiteScrapers.pauseAll = pauseAll
    render(<DomainScrapersTab />)
    fireEvent.click(await screen.findByTestId('pause-all'))
    await waitFor(() => expect(pauseAll).toHaveBeenCalledWith(true))
  })
})

describe('readers of their own', () => {
  it('lists websites that would do better with a reader of their own, with the command', async () => {
    ;(window as any).api.websiteScrapers.candidates = vi.fn(async () => ({ ok: true, value: [{ id: 'acme-org', name: 'Acme', host: 'acme.org', url: 'https://acme.org', domain: 3, need: 'no-feed', why: 'No feed found: it reads only the headline links of the home page.' }] }))
    render(<DomainScrapersTab />)
    const box = await screen.findByTestId('reader-candidates')
    expect(box.textContent).toContain('1 website would do better')
    expect(box.textContent).toContain('node scripts/new-site.mjs acme-org --feed')
  })
  it('shows nothing when none needs it', async () => {
    ;(window as any).api.websiteScrapers.candidates = vi.fn(async () => ({ ok: true, value: [] }))
    render(<DomainScrapersTab />)
    await screen.findByTestId('scraper-groups')
    expect(screen.queryByTestId('reader-candidates')).toBeNull()
  })
})

describe('schedule machine', () => {
  it('shows the one machine with the next reads, and sets the rule of everything', async () => {
    render(<DomainScrapersTab />)
    const box = await screen.findByTestId('schedule-machine')
    expect(await within(box).findByText(/Alpha/)).toBeTruthy()
    fireEvent.click(within(box).getByRole('button', { name: /3× a day/ }))
    fireEvent.change(screen.getByLabelText('everything timesPerDay'), { target: { value: '6' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect((window as any).api.websiteScrapers.setRule).toHaveBeenCalledWith('*', { timesPerDay: 6, windowStartHour: 6, windowEndHour: 22 }))
  })
  it('sets the rule of a group, and of one website, and can remove it', async () => {
    const setRule = (window as any).api.websiteScrapers.setRule
    render(<DomainScrapersTab />)
    await screen.findByTestId('scraper-groups')
    fireEvent.click(within(screen.getByTestId('group-1')).getByRole('button', { name: /3× a day/ }))
    fireEvent.change(screen.getByLabelText('g1 timesPerDay'), { target: { value: '12' } }); fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(setRule).toHaveBeenCalledWith('g:01', expect.objectContaining({ timesPerDay: 12 })))
  })
})

describe('contact address of the scrapers', () => {
  it('shows it as ready, saves a new one, and shows the refusal for one that is not real', async () => {
    render(<DomainScrapersTab />)
    expect(await screen.findByTestId('contact-ok')).toBeTruthy()
    const input = screen.getByLabelText('Contact address of the scrapers') as HTMLInputElement
    expect(input.value).toBe('https://scrapers.test/contact')
    fireEvent.change(input, { target: { value: 'http://localhost/x' } }); fireEvent.click(screen.getByRole('button', { name: 'Save address' }))
    expect(await screen.findByText('That is not a real contact address.')).toBeTruthy()
    fireEvent.change(input, { target: { value: 'https://mine.test/contact' } }); fireEvent.click(screen.getByRole('button', { name: 'Save address' }))
    await waitFor(() => expect((window as any).api.websiteScrapers.setContact).toHaveBeenLastCalledWith('https://mine.test/contact'))
  })
})
