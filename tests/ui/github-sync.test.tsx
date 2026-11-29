// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardCommonPage, SyncReportLine, isCommonTab } from '../../src/renderer/src/components/smart-ai'
import { DEFAULT_SYNC, type SyncReport, type SyncView } from '../../src/shared/github-sync'

const report = (o: Partial<SyncReport> = {}): SyncReport => ({ day: '2026-11-29', at: 1, pushed: [{ repo: 'jobs', path: 'jobs/2026/11/2026-11-22.related.jsonl', bytes: 5000 }], waiting: [], removed: 12, freedBytes: 4_000_000, errors: [], note: 'Pushed and cleaned.', ...o })
const view = (o: Partial<SyncView> = {}): SyncView => ({ settings: { ...DEFAULT_SYNC, enabled: true }, pushedFiles: 3, pushedBytes: 20_000, outbox: 2, reports: [report()], ...o })
const state = vi.fn(); const set = vi.fn(); const run = vi.fn(); const create = vi.fn()
beforeEach(() => { state.mockReset().mockResolvedValue({ ok: true, value: view() }); set.mockReset().mockResolvedValue({ ok: true, value: {} }); run.mockReset().mockResolvedValue({ ok: true, value: report() }); create.mockReset().mockResolvedValue({ ok: true, value: { repo: 'yamilogic/cosmic-private-logs', created: true } }); Object.assign(window, { api: { collections: { githubSyncState: state, githubSyncSet: set, githubSyncRun: run, githubSyncCreateRepo: create } } }) })
afterEach(cleanup)

describe('GitHub & cleaning', () => {
  it('is a page of the Scraper Controller dropdown', () => { expect(isCommonTab('card-sc-github')).toBe(true) })
  it('shows the switch, the three repos with public/private and the approval, the rules and the daily reports', async () => {
    render(<CardCommonPage tab="card-sc-github" />)
    expect((await screen.findByTestId('gs-repo-private')).textContent).toMatch(/yamilogic\/cosmic-private-logs · private/); expect(screen.getByTestId('gs-repo-public').textContent).toMatch(/· public/)
    expect((screen.getByTestId('gs-approve-private') as HTMLInputElement).checked).toBe(false); expect(screen.getByText(/stay on this laptop 7 days/)).toBeTruthy(); expect(screen.getByText(/Keys, tokens, passwords, cookies and resumes never leave/)).toBeTruthy()
    expect(screen.getByTestId('gs-report-2026-11-29').textContent).toContain('1 files pushed'); expect(screen.getByText(/2 waiting in the local outbox/)).toBeTruthy()
  })
  it('turning it on, approving a repo, choosing encrypted and creating a repo are your own clicks', async () => {
    state.mockResolvedValue({ ok: true, value: view({ settings: { ...DEFAULT_SYNC } }) }); render(<CardCommonPage tab="card-sc-github" />)
    fireEvent.click(await screen.findByTestId('gs-enabled')); await waitFor(() => expect(set).toHaveBeenCalledWith({ enabled: true }))
    fireEvent.click(screen.getByTestId('gs-approve-jobs')); await waitFor(() => expect(set).toHaveBeenCalledWith({ approved: { jobs: true } }))
    fireEvent.change(screen.getByTestId('gs-mode-public'), { target: { value: 'encrypted' } }); await waitFor(() => expect(set).toHaveBeenCalledWith({ mode: { news: 'encrypted' } }))
    fireEvent.change(screen.getByTestId('gs-mode-private'), { target: { value: 'off' } }); await waitFor(() => expect(set).toHaveBeenCalledWith({ mode: { logs: 'off' } }))
    fireEvent.click(screen.getByTestId('gs-create-private')); await waitFor(() => expect(create).toHaveBeenCalledWith('private')); expect((await screen.findByTestId('gs-msg')).textContent).toBe('Created yamilogic/cosmic-private-logs.')
    expect(run).not.toHaveBeenCalled()
  })
  it('Run now shows the one-line result; a report with waiting files says why', async () => {
    state.mockResolvedValue({ ok: true, value: view({ reports: [report({ pushed: [], waiting: [{ repo: 'jobs', path: 'p', why: 'Repo "cosmic-jobs-archive" is not approved yet' }], removed: 0, freedBytes: 0, note: 'Files are ready in the outbox' })] }) }); render(<CardCommonPage tab="card-sc-github" />)
    fireEvent.click(await screen.findByTestId('gs-run')); await waitFor(() => expect(run).toHaveBeenCalled()); expect((await screen.findByTestId('gs-msg')).textContent).toMatch(/GitHub sync: 1 files pushed/)
    expect(screen.getByTestId('gs-report-2026-11-29').textContent).toMatch(/waiting: Repo "cosmic-jobs-archive" is not approved yet/)
  })
  it('the report line (morning banner, observer strip): off, not run yet, and the latest result with its first error', async () => {
    state.mockResolvedValue({ ok: true, value: view({ settings: { ...DEFAULT_SYNC } }) }); render(<SyncReportLine />); expect((await screen.findByTestId('sync-report-line')).textContent).toMatch(/is off/); cleanup()
    state.mockResolvedValue({ ok: true, value: view({ reports: [] }) }); render(<SyncReportLine />); expect((await screen.findByTestId('sync-report-line')).textContent).toMatch(/has not run yet/); cleanup()
    state.mockResolvedValue({ ok: true, value: view({ reports: [report({ errors: ['private: not a private repo'] })] }) }); render(<SyncReportLine />); expect((await screen.findByTestId('sync-report-line')).textContent).toMatch(/12 local days cleaned.*not a private repo/)
  })
})
