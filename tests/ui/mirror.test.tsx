// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardCommonPage, isCommonTab, withCommonRows } from '../../src/renderer/src/components/smart-ai'
import type { AnalysisView, Improvement, MirrorView } from '../../src/shared/mirror'

const t = new Date(2026, 10, 29, 23, 30).getTime()
const imp = (id: string, status: Improvement['status'], o: Partial<Improvement> = {}): Improvement => ({ id, text: `Advice ${id}`, why: `Because ${id}`, who: 'code', status, day: '2026-11-29', addedAt: t, updatedAt: t, by: 'rules', ...o })
const analysis = (): AnalysisView => ({ day: '2026-11-29', personId: 'p', generatedAt: t, by: 'hermes', summary: 'Explored scrapers most; one timeout at 09:20.', added: [], findings: [{ id: 'f1', kind: 'error', title: 'Error repeated 2 times: scraper timeout', detail: 'On c, first at 09:20, last at 09:40.', evidence: '2 events' }],
  digest: { day: '2026-11-29', generatedAt: t, events: 120, humanEvents: 80, agentEvents: 12, cards: 5, byHour: Array.from({ length: 24 }, (_, h) => (h === 9 ? 40 : 1)), byKind: {}, topCards: [], agentActs: [], agentFailures: 0, triggers: {}, agents: { hermes: 12 }, window: { minimize: 3, maximize: 2, restore: 4, fullscreen: 0 }, errors: [{ message: 'scraper timeout', n: 2, firstAt: t, lastAt: t, cardId: 'c' }], slow: [], gaps: [], work: { done: 3, open: 2, missed: 1, scrapes: 4, learning: 2 }, firstAt: t, lastAt: t } })
const view = (o: Partial<MirrorView> = {}): MirrorView => ({ day: '2026-11-29', days: ['2026-11-29', '2026-11-28'], analysis: analysis(), improvements: [imp('a', 'new'), imp('b', 'done', { by: 'claude-code', note: 'fixed', updatedAt: t + 3_600_000 })], settings: { time: '23:30', agent: true, engine: 'hermes' }, ...o })
const state = vi.fn(); const run = vi.fn(); const mark = vi.fn()
beforeEach(() => { state.mockReset().mockResolvedValue({ ok: true, value: view() }); run.mockReset().mockResolvedValue({ ok: true, value: analysis() }); mark.mockReset().mockResolvedValue({ ok: true, value: imp('a', 'done') }); Object.assign(window, { api: { collections: { mirrorState: state, mirrorRun: run, mirrorMark: mark } } }) })
afterEach(cleanup)

describe('Orbit Mirror', () => {
  it('is the LAST dropdown of every card, pinned under the Toolbox: Today analysis, then History', () => {
    const gs = withCommonRows([{ id: 'start', title: 'Start', items: [] }], 'x', () => undefined, 0, 'p'); const g = gs.at(-1)!
    expect(g).toMatchObject({ id: 'orbit-mirror', pinned: true }); expect(g.title).toMatch(/Orbit Mirror/); expect(g.items.map((i) => i.label)).toEqual(['Today analysis', 'History']); expect(g.items.every((i) => isCommonTab(i.id))).toBe(true)
  })
  it('Today analysis: summary with who analysed and when, numbers, hours, what stood out with times, and the advice', async () => {
    render(<CardCommonPage tab="card-mirror-today" />)
    expect((await screen.findByTestId('an-summary')).textContent).toMatch(/analysed .* by hermes/); expect(screen.getByTestId('an-summary').textContent).toContain('Explored scrapers most')
    expect(screen.getByTestId('an-findings').textContent).toMatch(/first at 09:20, last at 09:40/); expect(screen.getByTestId('im-list').textContent).toContain('Advice a')
  })
  it('advice already done is hidden by default (never suggested again) and shown with who did it, the note and the time when asked', async () => {
    render(<CardCommonPage tab="card-mirror-today" />)
    await screen.findByTestId('im-a'); expect(screen.queryByTestId('im-b')).toBeNull()
    fireEvent.click(screen.getByTestId('im-hide')); const b = await screen.findByTestId('im-b'); expect(b.textContent).toMatch(/Note: fixed/); expect(b.textContent).toMatch(/by claude-code/); expect(b.textContent).toMatch(/changed/)
  })
  it('you mark an improvement; "Analyse now" and "With the agent" run it', async () => {
    render(<CardCommonPage tab="card-mirror-today" />)
    fireEvent.change(await screen.findByTestId('im-status-a'), { target: { value: 'done' } }); await waitFor(() => expect(mark).toHaveBeenCalledWith({ personId: 'vp-person-ashutosh', id: 'a', status: 'done' }))
    fireEvent.click(screen.getByTestId('mi-run')); await waitFor(() => expect(run).toHaveBeenLastCalledWith({ personId: 'vp-person-ashutosh', agent: false }))
    fireEvent.click(screen.getByTestId('mi-run-agent')); await waitFor(() => expect(run).toHaveBeenLastCalledWith({ personId: 'vp-person-ashutosh', agent: true }))
  })
  it('says what to expect when nothing was analysed; History lists the days and opens one', async () => {
    state.mockResolvedValue({ ok: true, value: view({ day: null, days: [], analysis: null, improvements: [] }) }); render(<CardCommonPage tab="card-mirror-today" />)
    expect((await screen.findByTestId('mi-none')).textContent).toMatch(/after 23:30/); expect(screen.getByTestId('im-empty')).toBeTruthy(); cleanup()
    state.mockResolvedValue({ ok: true, value: view() }); render(<CardCommonPage tab="card-mirror-history" />)
    fireEvent.click((await screen.findByTestId('mh-2026-11-28')).querySelector('button')!); await waitFor(() => expect(state).toHaveBeenLastCalledWith({ personId: 'vp-person-ashutosh', day: '2026-11-28' }))
  })
})
