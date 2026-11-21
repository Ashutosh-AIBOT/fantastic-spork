// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TimelineBoard, timelineOf } from '../../src/cards-collection/freelancer/renderer/system/TimelineBoard'

const item = (title: string, year: string | null, url = 'https://www.wikidata.org/wiki/Q1') => ({ title, url, publishedAt: null, snippet: '', fetchedAt: '2026-11-22T00:00:00Z', ...(year ? { metric: { label: 'year', value: year } } : {}), tag: 'Life' })
const lists = { a: [item('Studied at Penn', '1991'), item('Born in Pretoria', '1971'), item('A news story', null)], b: [item('Born in Pretoria', '1971'), item('Founded SpaceX', '2002')] }
beforeEach(() => { (window as unknown as { api: unknown }).api = { websiteScrapers: { items: vi.fn(async (h: string) => ({ ok: true, value: (lists as Record<string, unknown[]>)[h] ?? [] })) } } })
afterEach(cleanup)

describe('timeline board', () => {
  it('keeps only the entries with a year, once each, oldest first', () => { expect(timelineOf([lists.a, lists.b]).map((i) => [i.metric!.value, i.title])).toEqual([['1971', 'Born in Pretoria'], ['1991', 'Studied at Penn'], ['2002', 'Founded SpaceX']]) })
  it('shows the years from birth with a link to the source, and nothing for cards with no dated entries', async () => {
    render(<TimelineBoard hosts={['a', 'b']} version={1} title="Year by year" />)
    const rows = await screen.findAllByTestId('timeline-row'); expect(rows.map((r) => r.textContent)).toEqual(['1971Born in PretoriaLife', '1991Studied at PennLife', '2002Founded SpaceXLife']); expect(rows[0]!.querySelector('a')!.getAttribute('href')).toBe('https://www.wikidata.org/wiki/Q1')
    cleanup(); render(<TimelineBoard hosts={['none']} version={1} />); await waitFor(() => expect((window as unknown as { api: { websiteScrapers: { items: { mock: { calls: unknown[] } } } } }).api.websiteScrapers.items.mock.calls.length).toBeGreaterThan(2)); expect(screen.queryByTestId('timeline-board')).toBeNull()
  })
})
