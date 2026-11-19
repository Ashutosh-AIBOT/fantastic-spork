import { describe, expect, it } from 'vitest'
import { createGenericScraper, createLatestStore, createScraperService, feedLinks, headlineLinks, type PoliteHttp, type SiteSummaryRecord } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const mem = () => { const m = new Map<string, string>(); return { read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) } } }
const http = (pages: Record<string, { status?: number; body: string }>): PoliteHttp => ({ get: async (url) => ({ status: pages[url]?.status ?? (pages[url] ? 200 : 404), body: pages[url]?.body ?? '', finalUrl: url, contentType: 'text/html' }) })
const site = { id: 'ex-org', url: 'https://ex.org/' }
const ctx = (h: PoliteHttp) => ({ http: h, now: () => Date.parse('2026-11-19T10:00:00Z'), signal: new AbortController().signal, site: {} as never, source: {} as never, config: {} as never })
const RSS = '<?xml version="1.0"?><rss><channel><item><title>First story</title><link>https://ex.org/a</link><pubDate>Thu, 19 Nov 2026 08:00:00 GMT</pubDate></item><item><title>Second story</title><link>https://ex.org/b</link></item></channel></rss>'

describe('generic scraper', () => {
  it('finds the feed a page announces and reads it', async () => {
    const h = http({ 'https://ex.org/': { body: '<link rel="alternate" type="application/rss+xml" href="/news.xml">' }, 'https://ex.org/news.xml': { body: RSS } })
    const r = await createGenericScraper(site).scrape(ctx(h))
    expect(r.rung).toBe('feed'); expect(r.health).toBe('healthy'); expect(r.items.map((i) => i.title)).toEqual(['First story', 'Second story'])
    expect(r.items[0]).toMatchObject({ siteId: 'ex-org', sourceId: 'ex-org' })
  })
  it('tries the usual feed addresses when the page announces none', async () => {
    const r = await createGenericScraper(site).scrape(ctx(http({ 'https://ex.org/': { body: '<html></html>' }, 'https://ex.org/feed': { body: RSS } })))
    expect(r.rung).toBe('feed'); expect(r.items).toHaveLength(2)
  })
  it('falls back to headline links on the same site, reporting it as a fallback', async () => {
    const html = '<main><a href="/news/a-long-enough-title">A headline with enough words here</a><a href="https://other.com/x/yyyyyyy">Another site headline with many words</a><a href="/x">Short</a></main>'
    const r = await createGenericScraper(site).scrape(ctx(http({ 'https://ex.org/': { body: html } })))
    expect(r.rung).toBe('listing'); expect(r.health).toBe('degraded'); expect(r.items).toHaveLength(1)
    expect(headlineLinks(html, 'https://ex.org/')[0].url).toBe('https://ex.org/news/a-long-enough-title')
  })
  it('reports a refusal as blocked, never as success, and a page with nothing as nothing found', async () => {
    expect((await createGenericScraper(site).scrape(ctx(http({ 'https://ex.org/': { status: 429, body: '' } })))).health).toBe('blocked')
    const empty = await createGenericScraper(site).scrape(ctx(http({ 'https://ex.org/': { body: '<html></html>' } })))
    expect(empty.items).toHaveLength(0); expect(empty.reason).toMatch(/No feed/)
  })
  it('resolves relative feed links', () => { expect(feedLinks('<link rel="alternate" type="application/atom+xml" href="feed.atom">', 'https://ex.org/blog/')).toEqual(['https://ex.org/blog/feed.atom']) })
})

describe('scraper service with a pool of websites', () => {
  const pool = Array.from({ length: 60 }, (_, i): SiteSummaryRecord => ({ id: `s${i}`, name: `S${i}`, host: `s${i}.org`, url: `https://s${i}.org`, kind: 'source', domain: 3, status: 'pending' }))
  const setup = (on: Set<string>, t = { v: Date.parse('2026-11-19T08:00:00') }) => {
    const store = createLatestStore(mem()); const ran: string[] = []
    const svc = createScraperService({
      http: {} as PoliteHttp, store, sink: () => {}, suiteId: 'x', now: () => t.v, sites: [], pool, scopeOn: (id) => on.has(id),
      load: async (id) => ({ id, scrape: async () => { ran.push(id); return { items: [], rung: 'feed' as const, health: 'healthy' as const } } }),
      settings: { read: async () => null, write: async () => undefined }
    })
    return { svc, store, ran, t }
  }
  it('runs nothing when nothing is on', async () => { const { svc } = setup(new Set()); expect(await svc.tick()).toBe(0) })
  it('a site that is on runs soon, but only 25 never-run sites start per step', async () => {
    const { svc } = setup(new Set(pool.map((s) => s.id)))
    expect(await svc.tick()).toBe(25)
  })
  it('only sites that are on run; the domain list shows each with its state', async () => {
    const { svc, ran } = setup(new Set(['s1', 's2']))
    expect(await svc.tick()).toBe(2); await svc.runNow('s1')
    expect(new Set(ran)).toEqual(new Set(['s1', 's2']))
    const rows = await svc.listDomain(3)
    expect(rows).toHaveLength(60); expect(rows.filter((r) => r.enabled).map((r) => r.id).sort()).toEqual(['s1', 's2'])
  })
  it('a site that failed five times in a row rests for a day', async () => {
    const { svc, store, t } = setup(new Set(['s1']))
    for (let i = 0; i < 5; i++) await store.addRun('s1', { at: t.v - 3_600_000 * (i + 1), outcome: 'error', rung: null, items: 0, newItems: 0, durationMs: 1 })
    expect(await svc.tick()).toBe(0)
    t.v += 2 * 86_400_000
    expect(await svc.tick()).toBe(1)
  })
})

describe('generic scraper reads every link of a site', () => {
  const FEED = (n: string) => `<rss><channel><item><title>Story ${n}</title><link>https://ex.org/${n}</link></item></channel></rss>`
  const h = (pages: Record<string, string>): PoliteHttp => ({ get: async (u) => ({ status: pages[u] ? 200 : 404, body: pages[u] ?? '', finalUrl: u, contentType: 'x' }) })
  const ctx = (http: PoliteHttp, now = Date.parse('2026-11-20T10:00:00Z')) => ({ http, now: () => now, signal: new AbortController().signal, site: {} as never, source: {} as never, config: {} as never })
  it('reads a source link that is itself a feed, and merges the items of all links', async () => {
    const r = await createGenericScraper({ id: 'ex', url: 'https://ex.org/' }, ['https://ex.org/a.xml', 'https://ex.org/b.xml']).scrape(ctx(h({ 'https://ex.org/': '<html></html>', 'https://ex.org/a.xml': FEED('a'), 'https://ex.org/b.xml': FEED('b') })))
    expect(r.rung).toBe('feed'); expect(r.items.map((i) => i.title).sort()).toEqual(['Story a', 'Story b'])
  })
  it('reads at most 6 links a run and moves on to the next ones the next day', async () => {
    const links = Array.from({ length: 20 }, (_, i) => `https://ex.org/f${i}.xml`)
    const pages = Object.fromEntries(links.map((u, i) => [u, FEED(String(i))]))
    const day1 = await createGenericScraper({ id: 'ex', url: 'https://ex.org/' }, links).scrape(ctx(h(pages)))
    const day2 = await createGenericScraper({ id: 'ex', url: 'https://ex.org/' }, links).scrape(ctx(h(pages), Date.parse('2026-11-21T10:00:00Z')))
    expect(day1.items.length).toBeLessThanOrEqual(6); expect(day2.items.length).toBeLessThanOrEqual(6)
    expect(day1.items.map((i) => i.url)).not.toEqual(day2.items.map((i) => i.url))
  })
  it('one failing link does not stop the others', async () => {
    const bad: PoliteHttp = { get: async (u) => { if (u.endsWith('bad')) throw new Error('boom'); return { status: 200, body: u.endsWith('a.xml') ? FEED('a') : '<html></html>', finalUrl: u, contentType: 'x' } } }
    const r = await createGenericScraper({ id: 'ex', url: 'https://ex.org/' }, ['https://ex.org/bad', 'https://ex.org/a.xml']).scrape(ctx(bad))
    expect(r.items.map((i) => i.title)).toEqual(['Story a'])
  })
})
