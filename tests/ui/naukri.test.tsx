// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NaukriAgentPanel, NaukriControlPanel, NaukriJobsPage, NaukriRailStats, filterJobs, DEFAULT_FILTER } from '../../src/All-Scrapping/suites-collection/jobportals-scrapper/naukri/renderer'
import type { NaukriJobView, NaukriState } from '../../src/shared/ipc-contract'
import { DEFAULT_SETTINGS } from '../../src/All-Scrapping/suites-collection/jobportals-scrapper/naukri'

const NOW = new Date().toISOString()
const job = (o: Partial<NaukriJobView>): NaukriJobView => ({ key: o.title ?? 'k', title: 'x', company: 'Acme', location: 'Pune', remote: false, experience: '0-2 Yrs', skills: ['Python'], url: 'https://www.naukri.com/job-1', postedText: 'Just now', salaryText: null, snippet: '', firstSeen: NOW, lastSeen: NOW, score: 70, reasons: ['Title has python'], appliedAt: null, ...o })
const jobs = [job({ title: 'Python Developer', score: 90 }), job({ title: 'Data Analyst', postedText: '1 day ago', score: 40, company: 'Zed', remote: true }), job({ title: 'AI Engineer', postedText: 'Few hours ago', score: 80 })]
const state = (o: Partial<NaukriState> = {}): NaukriState => ({
  settings: { ...DEFAULT_SETTINGS, enabled: false, searches: ['python'] }, jobs, stats: { scrapedToday: 5, scrapedTotal: 40, appliedToday: 2, appliedTotal: 7 }, applyLog: [], running: false, progress: null, nextRunAt: null, profileReady: true,
  runs: [{ at: NOW, trigger: 'manual', durationMs: 12000, searches: ['python'], scanned: 40, fresh: 3, blocked: null, newTitles: ['Python Developer · Acme'] }], ...o
})
const saveSettings = vi.fn(async () => ({ ok: true as const, value: state().settings }))
const run = vi.fn(async () => ({ ok: true as const, value: null }))
const agent = vi.fn(async (m: string, _history: unknown[] = []) => ({ ok: true as const, value: { reply: `You asked: ${m}`, usedAi: false } }))
const me = { name: 'Asha Rao', headline: 'Data Scientist', email: 'a@b.co', phone: '', summary: 'Python analyst.', skills: ['Python', 'SQL'], education: ['B.Tech'], experienceYears: 0, resumes: [{ file: 'a.pdf', role: 'Data Scientist' }], answers: { 'notice period': 'Immediate' }, updatedAt: null }
const person = vi.fn(async () => ({ ok: true as const, value: me }))
const refreshPerson = vi.fn(async () => ({ ok: true as const, value: me }))
const setAnswer = vi.fn(async () => ({ ok: true as const, value: me }))
const applyOpen = vi.fn(async (_k: string) => ({ ok: true as const, value: { title: 'Python Developer', company: 'Acme', state: 'ready', detail: 'The Apply button is ready.' } }))
const applyPress = vi.fn(async (_k: string) => ({ ok: true as const, value: { ok: true as const, state: 'applied', detail: 'Naukri says the application was sent.', questions: [] as Array<{ label: string; type: string; options: string[] }> } }))
const applyClose = vi.fn(async () => ({ ok: true as const, value: null }))
const applyDraft = vi.fn(async (_k: string) => ({ ok: true as const, value: [{ label: 'Notice period', type: 'text', options: [] as string[], value: 'Immediate', source: 'saved' as const }, { label: 'Why this job?', type: 'text', options: [] as string[], value: null, source: 'missing' as const }] }))
const applyFill = vi.fn(async (_k: string, _d: unknown[]) => ({ ok: true as const, value: 1 }))
const autoStatus = vi.fn(async () => ({ ok: true as const, value: { queue: ['a', 'b'], nextAt: NOW, lastRoundAt: NOW, stopped: null as string | null } }))
const autoReset = vi.fn(async () => ({ ok: true as const, value: null }))
const markApplied = vi.fn(async () => ({ ok: true as const, value: null }))
const mock = (s: NaukriState) => { (window as unknown as { api: unknown }).api = { naukri: { state: vi.fn(async () => ({ ok: true as const, value: s })), run, saveSettings, agent, markApplied, person, refreshPerson, setAnswer, applyOpen, applyPress, applyClose, applyDraft, applyFill, autoStatus, autoReset, onChanged: vi.fn(() => () => undefined) } } }

beforeEach(() => { saveSettings.mockClear(); run.mockClear(); agent.mockClear(); markApplied.mockClear(); applyOpen.mockClear(); applyPress.mockClear(); applyClose.mockClear(); localStorage.clear(); mock(state()) })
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

describe('Naukri agent, rail numbers, split and applied', () => {
  it('the agent panel suggests questions, sends them and shows the answer', async () => {
    render(<NaukriAgentPanel projectId="p1" />)
    fireEvent.click(screen.getByText('How many jobs today?'))
    await waitFor(() => expect(screen.getByText('You asked: How many jobs today?')).toBeTruthy())
    expect(agent).toHaveBeenCalledWith('How many jobs today?', [])
    fireEvent.change(screen.getByLabelText('Ask the Naukri agent'), { target: { value: 'details 1' } })
    await act(async () => { fireEvent.click(screen.getByText('Send')) })
    await waitFor(() => expect(screen.getByText('You asked: details 1')).toBeTruthy())
    expect(agent.mock.calls[1][1]).toHaveLength(2)
  })
  it('the rail shows scraped and applied numbers', async () => {
    render(<NaukriRailStats />)
    await waitFor(() => expect(screen.getByText('40')).toBeTruthy())
    expect(screen.getByText('Scraped today').previousSibling?.textContent).toBe('5')
    expect(screen.getByText('Applied total').previousSibling?.textContent).toBe('7')
  })
  it('Mark applied tells the service, and an applied job shows as applied', async () => {
    render(<NaukriJobsPage />)
    await waitFor(() => screen.getAllByTestId('naukri-job-card'))
    fireEvent.click(screen.getAllByText('Mark applied')[0]); expect(markApplied).toHaveBeenCalledWith('Python Developer', true)
    cleanup(); mock(state({ jobs: [job({ title: 'Done Job', appliedAt: NOW })] }))
    render(<NaukriJobsPage />); await waitFor(() => screen.getByText('✓ Applied'))
  })
  it('the Profile tab shows who you are, the resumes and saved answers, and saves or removes an answer', async () => {
    render(<NaukriControlPanel />)
    await waitFor(() => screen.getByTestId('naukri-overview-tab'))
    fireEvent.click(screen.getByRole('tab', { name: /Profile/ }))
    await waitFor(() => screen.getByTestId('naukri-profile-tab'))
    expect(screen.getByText('👤 Asha Rao')).toBeTruthy(); expect(screen.getByText('Python')).toBeTruthy(); expect(screen.getByText('a.pdf')).toBeTruthy(); expect(screen.getByText('Immediate')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'expected ctc' } }); fireEvent.change(screen.getByLabelText('Answer'), { target: { value: '4 LPA' } })
    await act(async () => { fireEvent.click(screen.getByText('Save answer')) }); expect(setAnswer).toHaveBeenCalledWith('expected ctc', '4 LPA')
    await act(async () => { fireEvent.click(screen.getByLabelText('Remove notice period')) }); expect(setAnswer).toHaveBeenCalledWith('notice period', null)
    await act(async () => { fireEvent.click(screen.getByText('Read my resumes')) }); expect(refreshPerson).toHaveBeenCalled()
  })
  it('supervised apply: reads the page, needs the box ticked and apply switched on, then presses', async () => {
    mock(state({ settings: { ...state().settings, applyEnabled: true } }))
    render(<NaukriJobsPage />)
    await waitFor(() => screen.getAllByTestId('naukri-job-card'))
    fireEvent.click(screen.getAllByText('Apply…')[0])
    await waitFor(() => expect(screen.getByText('The Apply button is ready.')).toBeTruthy())
    expect(applyOpen).toHaveBeenCalledWith('Python Developer'); expect(applyPress).not.toHaveBeenCalled()
    const press = screen.getByText('Press Apply on Naukri') as HTMLButtonElement; expect(press.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText(/I want to apply/)); expect(press.disabled).toBe(false)
    await act(async () => { fireEvent.click(press) })
    await waitFor(() => expect(screen.getByText(/application was sent. It is counted/)).toBeTruthy())
    expect(applyPress).toHaveBeenCalledWith('Python Developer')
    fireEvent.click(screen.getByText('Close')); expect(applyClose).toHaveBeenCalled(); expect(screen.queryByTestId('naukri-apply-dialog')).toBeNull()
  })
  it('apply off: the dialog says so and the button stays disabled; questions are listed, not answered', async () => {
    render(<NaukriJobsPage />)
    await waitFor(() => screen.getAllByTestId('naukri-job-card'))
    fireEvent.click(screen.getAllByText('Apply…')[0])
    await waitFor(() => screen.getByText(/Applying is off/)); fireEvent.click(screen.getByLabelText(/I want to apply/))
    expect((screen.getByText('Press Apply on Naukri') as HTMLButtonElement).disabled).toBe(true)
    cleanup(); applyPress.mockImplementationOnce(async () => ({ ok: true as const, value: { ok: true as const, state: 'questions', detail: 'asking', questions: [{ label: 'Notice period', type: 'text', options: [] }] } }))
    mock(state({ settings: { ...state().settings, applyEnabled: true } })); render(<NaukriJobsPage />)
    await waitFor(() => screen.getAllByTestId('naukri-job-card')); fireEvent.click(screen.getAllByText('Apply…')[0])
    await waitFor(() => screen.getByLabelText(/I want to apply/)); fireEvent.click(screen.getByLabelText(/I want to apply/))
    await act(async () => { fireEvent.click(screen.getByText('Press Apply on Naukri')) })
    await waitFor(() => expect(screen.getByTestId('naukri-drafts')).toBeTruthy()); expect((screen.getByLabelText('Answer to Notice period') as HTMLInputElement).value).toBe('Immediate')
    expect(screen.getByText(/your saved answer/)).toBeTruthy(); expect(screen.getByText(/no answer yet/)).toBeTruthy(); expect(screen.getByText(/count it as applied/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Answer to Why this job?'), { target: { value: 'I like applied ML.' } })
    await act(async () => { fireEvent.click(screen.getByText('Fill into the Naukri window')) })
    expect(applyFill).toHaveBeenCalledWith('Python Developer', [expect.objectContaining({ value: 'Immediate' }), expect.objectContaining({ value: 'I like applied ML.' })]); await waitFor(() => screen.getByText(/Filled 1 of 2/))
  })
  it('the Auto apply tab shows the switch, the queue and every limit, and saves changes', async () => {
    render(<NaukriControlPanel />)
    await waitFor(() => screen.getByTestId('naukri-overview-tab')); fireEvent.click(screen.getByRole('tab', { name: /Auto apply/ }))
    await waitFor(() => screen.getByTestId('naukri-auto-tab'))
    expect(screen.getByText('Auto apply is off')).toBeTruthy()
    fireEvent.click(screen.getByLabelText(/Auto apply is off/)); expect(saveSettings).toHaveBeenCalledWith({ autoApply: true, applyEnabled: true })
    fireEvent.change(screen.getByLabelText('Gap at least (min)'), { target: { value: '8' } }); expect(saveSettings).toHaveBeenCalledWith({ gapMinMinutes: 8 })
    fireEvent.change(screen.getByLabelText('Most per hour'), { target: { value: '3' } }); expect(saveSettings).toHaveBeenCalledWith({ maxPerHour: 3 })
    fireEvent.change(screen.getByLabelText('Jobs per round'), { target: { value: '2' } }); expect(saveSettings).toHaveBeenCalledWith({ picksPerRound: 2 })
    fireEvent.click(screen.getByLabelText(/Let my AI write answers/)); expect(saveSettings).toHaveBeenCalledWith({ aiAnswers: true })
    fireEvent.change(screen.getByLabelText('Skip companies'), { target: { value: 'Bad Corp\n\nOther Ltd' } }); fireEvent.blur(screen.getByLabelText('Skip companies')); expect(saveSettings).toHaveBeenCalledWith({ skipCompanies: ['Bad Corp', 'Other Ltd'] })
    fireEvent.click(screen.getByLabelText(/Quiet hours/)); expect(saveSettings).toHaveBeenCalledWith({ quietEnabled: true })
    expect(screen.getByText('Nothing applied or tried yet.')).toBeTruthy()
  })
})
