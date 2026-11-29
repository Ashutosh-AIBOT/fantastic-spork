// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardCommonPage, isCommonTab, withCommonRows } from '../../src/renderer/src/components/smart-ai'
import { FAMILIES, defaultControl, OWNER_ID, SYSTEM_ID, type ControlView } from '../../src/shared/scraper-control'

const view = (o: Partial<ControlView> = {}): ControlView => ({ personId: OWNER_ID, control: defaultControl(OWNER_ID), people: [], families: FAMILIES.map((f, i) => ({ id: f.id, title: f.title, icon: f.icon, about: f.about, on: f.id === 'jobs' || f.id === 'news', readable: f.id === 'leads' ? 30 : 0, inScope: f.id === 'leads' ? 10 : 0, auto: f.id === 'leads' || f.id === 'events' || f.id === 'companies', sites: i === 0 ? 1444 : 0, ran: i === 0 ? 1444 : 0, itemsToday: i === 0 ? 59016 : 0, newToday: i === 0 ? 16341 : 0, failedToday: i === 0 ? 6 : 0, lastAt: Date.now() - 600_000 })), ...o })
const state = vi.fn(); const set = vi.fn(); const report = vi.fn()
beforeEach(() => {
  state.mockReset().mockResolvedValue({ ok: true, value: view() }); set.mockReset().mockImplementation(async () => ({ ok: true, value: view() }))
  report.mockReset().mockResolvedValue({ ok: true, value: { sitesRan: 1444, registrySites: 1925, neverRun: 481, distinctJobs: 24648, longestPassMin: 95, days: [{ day: '2026-11-29', runs: 2143, sites: 504, read: 59016, fresh: 16341, failed: 6, avgSec: 2.6, matching: 112 }] } })
  Object.assign(window, { api: { collections: { scraperControlState: state, scraperControlSet: set, scraperJobsReport: report }, people: { list: async () => ({ ok: true, value: { people: [{ id: 'vp-person-thiago', name: 'Thiago' }], activeId: null } }) } } })
})
afterEach(cleanup)

describe('Scraper Controller', () => {
  it('is a sidebar dropdown on every card: Control first, then one row per family', () => {
    const g = withCommonRows([{ id: 'start', title: 'Start', items: [] }], 'x', () => undefined, 0, 'p').find((x) => x.id === 'scraper-controller')!
    expect(g.title).toMatch(/Scraper Controller/); expect(g.items.map((i) => i.label)).toEqual(['Control', 'Jobs scrapers', 'Company info', 'Events info', 'Leads', 'News & domains', 'GitHub & cleaning'])
    expect(g.items.every((i) => isCommonTab(i.id))).toBe(true)
  })
  it('Control: one switch per family with its numbers; a switch sends only that change', async () => {
    render(<CardCommonPage tab="card-sc-control" />)
    expect((await screen.findByTestId('sc-family-jobs')).textContent).toMatch(/1444 sites|1444/); expect(screen.getByTestId('sc-family-jobs').textContent).toContain('59016')
    expect((screen.getByTestId('sc-switch-jobs') as HTMLInputElement).checked).toBe(true); expect((screen.getByTestId('sc-switch-leads') as HTMLInputElement).checked).toBe(false)
    fireEvent.click(screen.getByTestId('sc-switch-leads')); await waitFor(() => expect(set).toHaveBeenCalledWith({ personId: OWNER_ID, patch: { families: { leads: true } } }))
    expect(screen.getByTestId('sc-family-leads').textContent).toMatch(/No scraper of this family has run/)
    expect(screen.getByTestId('sc-scope-leads').textContent).toMatch(/30 sites can be read · 10 are switched on in the scrapers/); expect(screen.getByTestId('sc-scope-news').textContent).toMatch(/chosen by domain in the Scraping page/)
  })
  it('access: tick a profile to let your agent read what its scrapers found', async () => {
    render(<CardCommonPage tab="card-sc-control" />)
    fireEvent.click(await screen.findByTestId(`sc-grant-${SYSTEM_ID}`)); await waitFor(() => expect(set).toHaveBeenCalledWith({ personId: OWNER_ID, patch: { grants: [SYSTEM_ID] } }))
    expect(await screen.findByTestId('sc-grant-vp-person-thiago')).toBeTruthy()
  })
  it('learning times and the token budget are saved together', async () => {
    render(<CardCommonPage tab="card-sc-control" />)
    fireEvent.change(await screen.findByTestId('sc-times'), { target: { value: '08:00, 20:00' } }); fireEvent.change(screen.getByTestId('sc-budget'), { target: { value: '5000' } }); fireEvent.click(screen.getByTestId('sc-save-learning'))
    await waitFor(() => expect(set).toHaveBeenCalledWith({ personId: OWNER_ID, patch: { learning: { times: ['08:00', '20:00'], tokenBudget: 5000 } } }))
  })
  it('the agent step is a switch (off by default) and the page says how many tokens the last learning used', async () => {
    render(<CardCommonPage tab="card-sc-control" />)
    const box = (await screen.findByTestId('sc-agent')) as HTMLInputElement; expect(box.checked).toBe(false)
    fireEvent.click(box); await waitFor(() => expect(set).toHaveBeenCalledWith({ personId: OWNER_ID, patch: { learning: { agent: true } } }))
    expect((await screen.findByTestId('sc-tokens')).textContent).toMatch(/Not learned yet|rules only|agent/)
  })
  it('Jobs scrapers: choose roles and years, save; the report shows each day with the matches', async () => {
    render(<CardCommonPage tab="card-sc-jobs" />)
    fireEvent.click(await screen.findByTestId('jp-remote')); fireEvent.change(screen.getByTestId('jp-max'), { target: { value: '2' } }); fireEvent.click(screen.getByTestId('jp-save'))
    await waitFor(() => expect(set).toHaveBeenCalled()); const jobs = set.mock.calls[0]![0].patch.jobs
    expect(jobs).toMatchObject({ remoteOnly: true, maxYears: 2 }); expect(jobs.roles).toContain('AI Engineer')
    fireEvent.click(await screen.findByTestId('sc-more-jobs')); await waitFor(() => expect(set).toHaveBeenLastCalledWith({ personId: OWNER_ID, patch: { moreJobSites: true } }))
    const row = await screen.findByTestId('jr-2026-11-29'); expect(row.textContent).toContain('59,016'); expect(row.textContent).toContain('112')
    expect(screen.getByTestId('jobs-report').textContent).toMatch(/481 job sites exist that have never run/)
  })
  it('a family with no scraper run says so honestly', async () => {
    render(<CardCommonPage tab="card-sc-events" />)
    expect((await screen.findByTestId('sc-none')).textContent).toMatch(/none of their sites has been read/)
  })
})
