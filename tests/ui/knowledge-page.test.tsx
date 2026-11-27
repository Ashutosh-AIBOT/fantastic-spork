// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KnowledgePage, knowledgeNodeOf } from '../../src/renderer/src/components/knowledge'
import type { SummaryView } from '../../src/shared/knowledge'
import { installFakeApi } from '../contract/fake-api'

type Api = { collections: Record<string, ReturnType<typeof vi.fn>> }
const api = (): Api['collections'] => (window as unknown as { api: Api }).api.collections
const T = Date.UTC(2026, 10, 27, 9)
const sv = (o: Partial<SummaryView>): SummaryView => ({ id: 1, node: 'card:c1', kind: 'numbers', period: 'day', start: '2026-11-27', text: '3 new items from 2 sites (2026-11-27, day).', stats: null, cites: [], builtAt: T, by: 'sql', dataVersion: 4, stale: false, ...o })

beforeEach(() => {
  installFakeApi()
  api().knowledgeStats = vi.fn(async () => ({ ok: true, value: { items: 1200, sources: 72, stories: 800, versions: 1500, runs: 4000, flagged: 30, archived: 0, firstSeenAt: T - 90 * 86_400_000, lastSeenAt: T, dataVersion: 4, imported: true } }))
  api().knowledgeSummary = vi.fn(async (q: { kind: string }) => ({ ok: true, value: q.kind === 'story' ? sv({ kind: 'story', by: 'ai', text: 'The rupee hit a record low [1].', cites: [{ n: 1, id: 9, title: 'Rupee falls', url: 'https://bbc.ex/1', source: 'bbc' }], stale: true }) : sv({}) }))
  api().knowledgeHistory = vi.fn(async () => ({ ok: true, value: [] }))
  api().knowledgeSearch = vi.fn(async () => ({ ok: true, value: [{ id: 9, source: 'bbc', title: 'Rupee falls', snippet: 'Record low.', url: 'https://bbc.ex/1', publishedAt: T - 86_400_000, publishedConf: 'site', firstSeenAt: T - 80_000_000, lastSeenAt: T, versions: 2, importance: 74, why: 'reported by 2 sites (+8)', storyId: 3, alsoReportedBy: ['reuters'], score: 1 }] }))
  api().knowledgeFeedback = vi.fn(async () => ({ ok: true, value: true }))
})
afterEach(cleanup)

const CARD = { cardId: 'c1', level: 'L12', label: 'News card' }

describe('Knowledge page of a card', () => {
  it('maps every level to its knowledge scope', () => {
    expect(knowledgeNodeOf({ cardId: 'L1:the-void', level: 'L1' })).toMatchObject({ scope: 'void' })
    expect(knowledgeNodeOf({ cardId: 'L6:earth', level: 'L6' })).toMatchObject({ scope: 'planet', id: 'earth' })
    expect(knowledgeNodeOf({ cardId: 'L9:acme', level: 'L9' })).toMatchObject({ scope: 'workspace', id: 'acme' })
    expect(knowledgeNodeOf({ cardId: 'home-1', level: 'L11', path: [{ level: 'L10', id: 'L10:p1' }] })).toMatchObject({ scope: 'profile', id: 'p1' })
    expect(knowledgeNodeOf({ cardId: 'c1', level: 'L12' })).toMatchObject({ scope: 'card', id: 'c1' })
  })

  it('Numbers first (free, with when it was built); Story shows its sources and says newer data arrived', async () => {
    await act(async () => { render(<KnowledgePage ctx={CARD} />) })
    expect(screen.getByTestId('summary-text').textContent).toBe('3 new items from 2 sites (2026-11-27, day).')
    expect(screen.getByTestId('summary-meta').textContent).toMatch(/built .* by counting · up to date/)
    expect(screen.getByTestId('knowledge-stats').textContent).toMatch(/^1200 items · 800 stories · 72 sites/)
    await act(async () => { fireEvent.click(screen.getByTestId('summary-story')) })
    expect(api().knowledgeSummary).toHaveBeenLastCalledWith({ node: { scope: 'card', id: 'c1', name: 'News card' }, kind: 'story', period: 'day', force: false })
    expect(screen.getByTestId('summary-meta').textContent).toMatch(/by the AI · newer data has arrived/)
    expect(screen.getByText('Rupee falls')).toBeTruthy()
  })

  it('search inside the card shows both dates, also-reported-by and why; noise removes it', async () => {
    await act(async () => { render(<KnowledgePage ctx={CARD} />) })
    fireEvent.change(screen.getByLabelText("Search this card's knowledge"), { target: { value: 'rupee' } })
    await act(async () => { fireEvent.click(screen.getByText('Search')) })
    const hits = screen.getByTestId('knowledge-hits').textContent!
    expect(hits).toMatch(/bbc · published .* · seen .* · changed 1× · also reported by reuters · importance 74/)
    expect(hits).toMatch(/why: reported by 2 sites/)
    await act(async () => { fireEvent.click(screen.getByText('🗑 noise')) })
    expect(api().knowledgeFeedback).toHaveBeenCalledWith({ itemId: 9, signal: 'noise' })
  })
})
