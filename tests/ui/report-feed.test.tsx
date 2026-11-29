// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardCommonPage, isCommonTab } from '../../src/renderer/src/components/smart-ai'
import type { FeedItem, FeedPage } from '../../src/shared/report-feed'

const item = (n: number, o: Partial<FeedItem> = {}): FeedItem => ({ id: `i${n}`, title: `Job ${n}`, org: `Org ${n}`, url: `https://x.com/${n}`, source: 'remoteok', location: 'Remote', remote: true, salary: n === 1 ? '10 LPA' : null, snippet: '', postedAt: Date.now() - 3_600_000, seenAt: Date.now(), score: 90 - n, why: [`Title has python ${n}`], applied: false, ...o })
const page = (o: Partial<FeedPage> = {}): FeedPage => ({ items: [item(1), item(2)], total: 60, page: 1, pages: 3, sources: [{ name: 'remoteok', n: 60 }], counts: { today: 40, yesterday: 20, all: 60 }, scored: true, basis: 'your job profile', updatedAt: Date.now(), ...o })
const feed = vi.fn()
beforeEach(() => { feed.mockReset().mockResolvedValue({ ok: true, value: page() }); Object.assign(window, { api: { collections: { reportFeed: feed } } }) })
afterEach(cleanup)

describe('Report Centre: Best jobs and Leads', () => {
  it('Best jobs: today first, counts for today and yesterday, the score and why, and what it is scored from', async () => {
    expect(isCommonTab('card-report-jobs') && isCommonTab('card-report-leads')).toBe(true)
    render(<CardCommonPage tab="card-report-jobs" />)
    await waitFor(() => expect(screen.getByTestId('rf-list').textContent).toContain('Job 1'))
    expect(feed).toHaveBeenCalledWith(expect.objectContaining({ kind: 'jobs', day: 'today', page: 1 }))
    expect(screen.getByTestId('rf-day-yesterday').textContent).toContain('(20)')
    expect(screen.getByTestId('rf-basis').textContent).toContain('your job profile')
    expect(screen.getByTestId('rf-list').textContent).toContain('Title has python 1')
  })
  it('Yesterday, All, a date, text, remote and order go to the query; paging goes to the next page', async () => {
    render(<CardCommonPage tab="card-report-jobs" />)
    await screen.findByText('Job 1')
    fireEvent.click(screen.getByTestId('rf-day-yesterday')); await waitFor(() => expect(feed).toHaveBeenLastCalledWith(expect.objectContaining({ day: 'yesterday' })))
    fireEvent.click(screen.getByTestId('rf-remote')); await waitFor(() => expect(feed).toHaveBeenLastCalledWith(expect.objectContaining({ remote: true })))
    fireEvent.change(screen.getByTestId('rf-sort'), { target: { value: 'new' } }); await waitFor(() => expect(feed).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'new' })))
    fireEvent.change(screen.getByTestId('rf-date'), { target: { value: '2026-11-20' } }); await waitFor(() => expect(feed).toHaveBeenLastCalledWith(expect.objectContaining({ day: '2026-11-20' })))
    feed.mockResolvedValue({ ok: true, value: page({ page: 2 }) })
    fireEvent.click(await screen.findByTestId('rf-next')); await waitFor(() => expect(feed).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })))
    await waitFor(() => expect((screen.getByTestId('rf-prev') as HTMLButtonElement).disabled).toBe(false))
  })
  it('compares two jobs side by side', async () => {
    render(<CardCommonPage tab="card-report-jobs" />)
    await screen.findByText('Job 1')
    fireEvent.click(screen.getByLabelText('Compare Job 1')); fireEvent.click(screen.getByLabelText('Compare Job 2'))
    const c = await screen.findByTestId('rf-compare')
    expect(c.textContent).toContain('Job 1'); expect(c.textContent).toContain('Job 2'); expect(c.textContent).toContain('10 LPA')
  })
  it('says honestly when nothing was scraped, and when the filters match nothing', async () => {
    feed.mockResolvedValue({ ok: true, value: page({ items: [], total: 0, pages: 1, counts: { today: 0, yesterday: 0, all: 0 } }) })
    render(<CardCommonPage tab="card-report-leads" />)
    expect((await screen.findByTestId('rf-none')).textContent).toMatch(/Leads scrapers/)
    expect(feed).toHaveBeenCalledWith(expect.objectContaining({ kind: 'leads' }))
    cleanup(); feed.mockResolvedValue({ ok: true, value: page({ items: [], total: 0, pages: 1 }) }); render(<CardCommonPage tab="card-report-jobs" />)
    expect((await screen.findByTestId('rf-empty')).textContent).toMatch(/No job matches/)
  })
})
