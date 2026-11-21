import { describe, expect, it } from 'vitest'
import { createArchive } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/engine/archive'
import { createHistoryStore } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/store/history'
import type { ScrapeItem } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/types'

const mem = (): { read: (k: string) => Promise<string | null>; write: (k: string, v: string) => Promise<void>; remove: (k: string) => Promise<void>; list: (p: string) => Promise<string[]> } => {
  const m = new Map<string, string>()
  return { read: async (k) => m.get(k) ?? null, write: async (k, v) => { m.set(k, v) }, remove: async (k) => { m.delete(k) }, list: async (p) => [...m.keys()].filter((k) => k.startsWith(p)) }
}
const item = (n: number, at: string, extra: Partial<ScrapeItem> = {}): ScrapeItem => ({ title: `Title ${n}`, url: `https://x.test/${n}`, snippet: '', publishedAt: null, fetchedAt: at, hash: `h${n}`, ...extra } as ScrapeItem)

async function setup(): Promise<ReturnType<typeof createArchive>> {
  const history = createHistoryStore(mem())
  await history.add('a', [...Array.from({ length: 12 }, (_, i) => item(i, '2026-11-20T10:00:00.000Z', { tag: i % 2 ? 'odd' : 'even' }))])
  await history.add('b', [item(100, '2026-11-21T10:00:00.000Z', { title: 'Quantum news', tag: 'science' })])
  return createArchive({ store: {} as never, history, now: () => Date.parse('2026-11-21T12:00:00Z') })
}

describe('archive.page', () => {
  it('counts everything, newest first, and splits into pages', async () => {
    const a = await setup(); const p1 = await a.page({ sites: ['a', 'b'], pageSize: 5 })
    expect(p1.total).toBe(13); expect(p1.pages).toBe(3); expect(p1.items).toHaveLength(5); expect(p1.items[0].title).toBe('Quantum news')
    const p3 = await a.page({ sites: ['a', 'b'], pageSize: 5, page: 3 }); expect(p3.items).toHaveLength(3)
  })
  it('clamps a page that is out of range and an absurd size', async () => {
    const a = await setup(); expect((await a.page({ sites: ['a', 'b'], pageSize: 5, page: 99 })).page).toBe(3)
    expect((await a.page({ sites: ['a', 'b'], pageSize: 100000 })).pageSize).toBe(200); expect((await a.page({ sites: ['a', 'b'], pageSize: 0, page: -4 })).page).toBe(1)
  })
  it('filters by day, word and tag, and lists the tags', async () => {
    const a = await setup()
    expect((await a.page({ sites: ['a', 'b'], day: '2026-11-21' })).total).toBe(1)
    expect((await a.page({ sites: ['a', 'b'], q: 'quantum' })).items[0].siteId).toBe('b')
    const odd = await a.page({ sites: ['a', 'b'], tag: 'odd' }); expect(odd.total).toBe(6); expect(odd.tags).toEqual(['even', 'odd', 'science'])
  })
  it('an empty store gives one empty page', async () => {
    const a = createArchive({ store: {} as never, now: () => 0 }); expect(await a.page({ sites: ['z'] })).toMatchObject({ items: [], total: 0, page: 1, pages: 1 })
  })
})
