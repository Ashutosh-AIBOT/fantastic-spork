// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardCommonPage, isCommonTab, withCommonRows } from '../../src/renderer/src/components/smart-ai'
import { SMART_ROWS } from '../../src/renderer/src/components/smart-ai/smart-pages'
import { localDay, rollupDay, type WorkEvent } from '../../src/shared/report-centre'

const now = Date.now()
const ev = (o: Partial<WorkEvent>): WorkEvent => ({ id: String(Math.random()), t: now, cardId: 'c', kind: 'note', title: 't', status: 'info', source: 'hermes', ...o })
const day = vi.fn(); const days = vi.fn(); const recent = vi.fn()
beforeEach(() => {
  const events = [ev({ kind: 'task', title: 'Read the news', taskId: 'a', status: 'open', t: now - 1000 }), ev({ kind: 'task', title: 'Read the news', taskId: 'a', status: 'done' }), ev({ kind: 'task', title: 'Clean caches', taskId: 'b', status: 'open' }), ev({ kind: 'scrape', title: '12 job pages read' })]
  day.mockReset().mockImplementation(async (d: string) => ({ ok: true, value: rollupDay(d, events) }))
  days.mockReset().mockResolvedValue({ ok: true, value: [localDay(now), '2026-11-20'] })
  recent.mockReset().mockResolvedValue({ ok: true, value: [ev({ kind: 'goal', title: 'Stage 2 target set to $8k' })] })
  Object.assign(window, { api: { collections: { reportWorkDay: day, reportWorkDays: days, reportWorkRecent: recent }, people: { data: async () => ({ ok: true, value: { values: { 'stage.1.status': 'Done', 'stage.1.target': '$5,000/mo' }, entries: [] } }) } } })
})
afterEach(cleanup)

describe('Report Centre', () => {
  it('is in every card sidebar as its own group, Xomni Work first, and on Profile Home', () => {
    const g = withCommonRows([{ id: 'start', title: 'Start', items: [] }], 'x', () => undefined, 0, 'p').find((x) => x.id === 'report-centre')!
    expect(g.title).toMatch(/Report Centre/); expect(g.items.map((i) => i.label)).toEqual(['Xomni Work', 'Goals progress', 'Best jobs', 'Leads'])
    expect(SMART_ROWS.filter((r) => r.group === 'Report Centre').map((r) => r.title)).toEqual(['Xomni Work', 'Goals progress', 'Best jobs', 'Leads'])
    expect(isCommonTab('card-report-work')).toBe(true); expect(isCommonTab('card-report-goals')).toBe(true)
  })
  it('Xomni Work shows today\'s plan with the last status of each task, and what was done', async () => {
    render(<CardCommonPage tab="card-report-work" />)
    const tasks = await screen.findByTestId('rw-tasks')
    await waitFor(() => expect(tasks.textContent).toContain('Read the news'))
    expect(tasks.textContent).toMatch(/✓ done/); expect(tasks.textContent).toMatch(/○ open/)
    expect(screen.getByLabelText('🕸️ Scraping').textContent).toContain('12 job pages read')
  })
  it('the owner can mark a task open, done or missed; the page asks for the new status', async () => {
    const upd = vi.fn(async () => ({ ok: true, value: {} })); Object.assign((window as unknown as { api: { collections: object } }).api.collections, { reportTaskUpdate: upd })
    render(<CardCommonPage tab="card-report-work" />)
    fireEvent.change(await screen.findByTestId('rw-status-b'), { target: { value: 'done' } })
    await waitFor(() => expect(upd).toHaveBeenCalledWith({ day: localDay(now), taskId: 'b', status: 'done' }))
    await waitFor(() => expect(day.mock.calls.length).toBeGreaterThan(1)) // the page reads the day again
  })
  it('lets you go to yesterday and to an older day, and says so when a day is empty', async () => {
    render(<CardCommonPage tab="card-report-work" />)
    fireEvent.click(await screen.findByTestId('rw-yesterday'))
    await waitFor(() => expect(day).toHaveBeenLastCalledWith(localDay(now - 86_400_000)))
    fireEvent.change(screen.getByTestId('rw-older'), { target: { value: '2026-11-20' } })
    await waitFor(() => expect(day).toHaveBeenLastCalledWith('2026-11-20'))
    expect(await screen.findByTestId('rw-empty')).toBeTruthy()
  })
  it('Goals progress shows the goal, each stage with its percent and the changes agents logged', async () => {
    render(<CardCommonPage tab="card-report-goals" />)
    await waitFor(() => expect(screen.getByTestId('rg-stage-1').textContent).toContain('Done'))
    expect(screen.getByTestId('rg-stage-1').textContent).toContain('$5,000/mo')
    expect(screen.getByTestId('rg-stages').querySelectorAll('li')).toHaveLength(5)
    await waitFor(() => expect(screen.getByText(/Stage 2 target set/)).toBeTruthy())
  })
})

describe('the life goal can be written on the page (B-12)', () => {
  const setValue = vi.fn(async () => ({ ok: true, value: { values: {}, entries: [] } }))
  beforeEach(() => { setValue.mockClear(); const a = (window as unknown as { api: { people: object } }).api; Object.assign(a.people, { setValue }) })
  it('Edit shows the headline and the lines; Save writes both keys', async () => {
    render(<CardCommonPage tab="card-report-goals" />); fireEvent.click(await screen.findByTestId('rg-goal-edit'))
    fireEvent.change(screen.getByTestId('rg-goal-headline'), { target: { value: 'Protect my family' } }); fireEvent.change(screen.getByTestId('rg-goal-lines'), { target: { value: 'Runway first\n\n  Then scale  ' } })
    fireEvent.click(screen.getByTestId('rg-goal-save'))
    await waitFor(() => expect(setValue).toHaveBeenCalledWith('vp-person-ashutosh', 'goal.headline', 'Protect my family')); expect(setValue).toHaveBeenCalledWith('vp-person-ashutosh', 'goal.lines', 'Runway first\nThen scale')
  })
  it('an empty headline goes back to the default goal (both keys cleared)', async () => {
    render(<CardCommonPage tab="card-report-goals" />); fireEvent.click(await screen.findByTestId('rg-goal-edit')); fireEvent.change(screen.getByTestId('rg-goal-headline'), { target: { value: '' } }); fireEvent.click(screen.getByTestId('rg-goal-save'))
    await waitFor(() => expect(setValue).toHaveBeenCalledWith('vp-person-ashutosh', 'goal.headline', '')); expect(setValue).toHaveBeenCalledWith('vp-person-ashutosh', 'goal.lines', '')
  })
})
