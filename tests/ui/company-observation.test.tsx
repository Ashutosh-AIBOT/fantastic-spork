// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CompanyObservabilityView } from '../../src/renderer/src/components/observability/CompanyObservabilityView'

const proj = (id: string, extra: object = {}) => ({ id, name: `Card ${id}`, profileId: 'p1', cardType: 'freelance', appId: 'slack', tokenSource: 'manual', ...extra }) as never
const T = new Date(2026, 10, 29, 10, 5).getTime()
const recent = vi.fn(); const combined = vi.fn(); const sync = vi.fn()
beforeEach(() => {
  recent.mockReset().mockResolvedValue({ ok: true, value: [{ id: 'e1', t: T, kind: 'scrape', title: '12 job pages read, 3 new', status: 'info', source: 'scrapers', cardId: 'app' }, { id: 'e2', t: T, kind: 'note', title: 'unrelated note', status: 'info', source: 'x', cardId: 'app' }] })
  combined.mockReset().mockResolvedValue({ ok: true, value: [{ t: T, kind: 'agent', cardId: 'vp-ashutosh-card-profilehome', level: 'L11', detail: 'sync_run · act · done', source: { layer: 'agent', method: 'hermes' }, outcome: 'ok' }] })
  sync.mockReset().mockResolvedValue({ ok: true, value: { settings: { enabled: false }, reports: [], pushedFiles: 0, pushedBytes: 0, outbox: 0 } })
  Object.assign(window, { api: { collections: { reportWorkRecent: recent, activityCombined: combined, githubSyncState: sync } } })
})
afterEach(cleanup)
const view = (projects = [proj('a'), proj('b', { tokenSource: 'session' })]) => render(<CompanyObservabilityView company={null} profiles={[{ id: 'p1', customName: 'Ash' } as never]} projects={projects} onClose={() => undefined} />)

describe('the Observation view shows only what was recorded (B-13)', () => {
  it('has none of the invented values it used to show', async () => {
    view(); await screen.findByTestId('co-runs'); fireEvent.click(screen.getByText(/Token & Session/)); fireEvent.click(screen.getByText(/Agent Audit/))
    const text = document.body.textContent ?? ''
    for (const fake of ['Just now', '2 mins ago', '200 OK', 'Healthy Tokens', 'Detection Level', 'Ingested 12 new docs', 'Immutable', 'Live Monitoring']) expect(text).not.toContain(fake)
  })
  it('runs: the journal lines about scraping, cleaning and research, not other notes', async () => {
    view(); const runs = await screen.findByTestId('co-runs'); await waitFor(() => expect(runs.textContent).toContain('12 job pages read, 3 new')); expect(runs.textContent).not.toContain('unrelated note')
  })
  it('audit: the agent events with who, what and the outcome', async () => {
    view(); fireEvent.click(screen.getByText(/Agent Audit/)); const a = await screen.findByTestId('co-audit'); await waitFor(() => expect(a.textContent).toMatch(/hermes/)); expect(a.textContent).toContain('sync_run · act · done')
  })
  it('credentials: says how each card signs in and does not claim it is healthy; says so when there is nothing', async () => {
    view(); fireEvent.click(screen.getByText(/Token & Session/)); const t = await screen.findByTestId('co-tokens'); expect(t.textContent).toMatch(/Saved key/); expect(t.textContent).toMatch(/Browser session/); expect(t.textContent).not.toMatch(/Healthy|Active/)
    cleanup(); recent.mockResolvedValue({ ok: true, value: [] }); combined.mockResolvedValue({ ok: true, value: [] }); view([]); expect((await screen.findByTestId('co-runs')).textContent).toMatch(/Nothing has been recorded/)
  })
  it('shows the daily GitHub sync line', async () => { view(); expect(await screen.findByTestId('sync-report-line')).toBeTruthy() })
})
