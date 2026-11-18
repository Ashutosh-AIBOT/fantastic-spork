// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NaukriControlPanel, NaukriJobsPage, filterJobs, DEFAULT_FILTER } from '../../src/suites-collection/jobportals-scrapper/naukri/renderer'
import type { NaukriJobView, NaukriState } from '../../src/shared/ipc-contract'

const NOW = new Date().toISOString()
const job = (o: Partial<NaukriJobView>): NaukriJobView => ({ key: o.title ?? 'k', title: 'x', company: 'Acme', location: 'Pune', remote: false, experience: '0-2 Yrs', skills: ['Python'], url: 'https://www.naukri.com/job-1', postedText: 'Just now', salaryText: null, snippet: '', firstSeen: NOW, lastSeen: NOW, score: 70, reasons: ['Title has python'], ...o })
const jobs = [job({ title: 'Python Developer', score: 90 }), job({ title: 'Data Analyst', postedText: '1 day ago', score: 40, company: 'Zed', remote: true }), job({ title: 'AI Engineer', postedText: 'Few hours ago', score: 80 })]
const state = (o: Partial<NaukriState> = {}): NaukriState => ({
  settings: { enabled: false, everyMinutes: 60, searches: ['python'], pagesPerSearch: 2, keep: 200, minFit: 30, applyEnabled: false, dailyApplyCap: 15 }, jobs, running: false, progress: null, nextRunAt: null, profileReady: true,
  runs: [{ at: NOW, trigger: 'manual', durationMs: 12000, searches: ['python'], scanned: 40, fresh: 3, blocked: null, newTitles: ['Python Developer · Acme'] }], ...o
})
const saveSettings = vi.fn(async () => ({ ok: true as const, value: state().settings }))
const run = vi.fn(async () => ({ ok: true as const, value: null }))
const mock = (s: NaukriState) => { (window as unknown as { api: unknown }).api = { naukri: { state: vi.fn(async () => ({ ok: true as const, value: s })), run, saveSettings } } }

beforeEach(() => { saveSettings.mockClear(); run.mockClear(); mock(state()) })
afterEach(cleanup)

describe('filterJobs', () => {
  it('filters by words, freshness, fit and remote; orders newest or best', () => {
    expect(filterJobs(jobs, { ...DEFAULT_FILTER, q: 'analyst' }).map((j) => j.title)).toEqual(['Data Analyst'])
    expect(filterJobs(jobs, { ...DEFAULT_FILTER, fresh: 'hours' }).map((j) => j.title)).toEqual(['Python Developer', 'AI Engineer'])
    expect(filterJobs(jobs, { ...DEFAULT_FILTER, minScore: 85 }).map((j) => j.title)).toEqual(['Python Developer'])
    expect(filterJobs(jobs, { ...DEFAULT_FILTER, remote: true }).map((j) => j.title)).toEqual(['Data Analyst'])
    expect(filterJobs(jobs, { ...DEFAULT_FILTER, sort: 'best' }).map((j) => j.title)).toEqual(['Python Developer', 'AI Engineer', 'Data Analyst'])
    expect(filterJobs(jobs, DEFAULT_FILTER)[0].title).toBe('Python Developer')
  })
})

describe('Naukri jobs page', () => {
  it('shows a card per job with posted time, found time and score, and filters', async () => {
    render(<NaukriJobsPage />)
    await waitFor(() => expect(screen.getAllByTestId('naukri-job-card')).toHaveLength(3))
    expect(screen.getByText('Posted: Just now')).toBeTruthy()
    expect(screen.getAllByText(/Found just now/).length).toBe(3)
    fireEvent.change(screen.getByLabelText('Search jobs'), { target: { value: 'analyst' } })
    expect(screen.getAllByTestId('naukri-job-card')).toHaveLength(1)
    fireEvent.change(screen.getByLabelText('Search jobs'), { target: { value: 'zzz' } })
    expect(screen.getByText('No job matches these filters.')).toBeTruthy()
  })
  it('Open sends the job address to the opener', async () => {
    const open = vi.fn(); render(<NaukriJobsPage onOpenUrl={open} />)
    await waitFor(() => screen.getAllByTestId('naukri-job-card'))
    fireEvent.click(screen.getAllByText('Open in Naukri')[0]); expect(open).toHaveBeenCalledWith('https://www.naukri.com/job-1')
  })
  it('Run now calls the service; empty and blocked states say what is wrong', async () => {
    render(<NaukriJobsPage />)
    await waitFor(() => screen.getAllByTestId('naukri-job-card'))
    await act(async () => { fireEvent.click(screen.getByText('Run now')) }); expect(run).toHaveBeenCalled()
    cleanup(); mock(state({ jobs: [], runs: [{ ...state().runs[0], blocked: 'Naukri showed a check on "python" page 1; the run stopped' }] }))
    render(<NaukriJobsPage />)
    await waitFor(() => expect(screen.getByText(/No jobs saved yet/)).toBeTruthy())
    expect(screen.getByText(/showed a check/)).toBeTruthy()
  })
})

describe('Naukri control panel', () => {
  it('has Schedule, Searches, Logs and Permissions; the schedule switch saves', async () => {
    render(<NaukriControlPanel />)
    await waitFor(() => screen.getByTestId('naukri-overview-tab'))
    expect(screen.getByText('Best matches right now')).toBeTruthy()
    expect(screen.getByRole('tab', { name: /Overview/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: /Schedule/ }))
    fireEvent.click(screen.getByLabelText(/Schedule is off/)); expect(saveSettings).toHaveBeenCalledWith({ enabled: true })
    fireEvent.click(screen.getByRole('tab', { name: /Logs/ })); expect(screen.getByText('Python Developer · Acme')).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: /Searches/ })); fireEvent.click(screen.getByText('Save searches')); expect(saveSettings).toHaveBeenCalledWith({ searches: ['python'] })
    fireEvent.click(screen.getByRole('tab', { name: /Permissions/ }))
    expect(screen.getByText('Apply to jobs').nextSibling?.textContent).toBe('off')
    fireEvent.click(screen.getByLabelText(/Allow applying/)); expect(saveSettings).toHaveBeenCalledWith({ applyEnabled: true })
  })
})
