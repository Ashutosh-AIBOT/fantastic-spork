import { describe, expect, it } from 'vitest'
import { adapt, awake, createGenericScraper, createStateStore, parseJsonLd, parseNewsSitemap, sitemapChildren, type PoliteHttp, type ScrapeContext, type SiteState } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const SITE = { id: 'demo-site', url: 'https://demo.example.org/' }
const FEED = '<?xml version="1.0"?><rss><channel><item><title>First news</title><link>https://demo.example.org/a</link><pubDate>Mon, 16 Nov 2026 10:00:00 GMT</pubDate><description>About a</description><dc:creator>Ada</dc:creator></item></channel></rss>'
const HOME = '<html><head><link rel="alternate" type="application/rss+xml" href="/rss.xml"></head><body>hello</body></html>'
const ok = (body: string, extra: object = {}, finalUrl = 'https://demo.example.org/'): Awaited<ReturnType<PoliteHttp['get']>> => ({ status: 200, body, finalUrl, contentType: 'text/html', ...extra })
const ctxOf = (get: PoliteHttp['get']): ScrapeContext => ({ site: SITE as never, source: SITE as never, config: { id: SITE.id, method: 'api' }, http: { get }, now: () => Date.parse('2026-11-20T10:00:00Z'), signal: new AbortController().signal })
const memoryOf = (start: SiteState = {}) => { let st = start; return { get: async () => st, patch: async (p: Partial<SiteState>) => { st = { ...st, ...p } }, peek: () => st } }

describe('structured data and news sitemaps', () => {
  it('reads articles announced in JSON-LD (also inside @graph), with author and date', () => {
    const html = `<script type="application/ld+json">{"@graph":[{"@type":"NewsArticle","headline":"Big news","url":"/big","datePublished":"2026-11-19","description":"Short","author":{"name":"Bea"}},{"@type":"Organization","name":"X"}]}</script><script type="application/ld+json">not json</script>`
    expect(parseJsonLd(html, 'https://a.org/')).toEqual([{ title: 'Big news', url: 'https://a.org/big', publishedAt: '2026-11-19', snippet: 'Short', author: 'Bea' }])
    expect(parseJsonLd('<p>none</p>', 'https://a.org/')).toEqual([])
  })
  it('reads a news sitemap and the children of a sitemap index; a plain sitemap gives no made-up titles', () => {
    const news = '<urlset><url><loc>https://a.org/1</loc><news:news><news:publication_date>2026-11-19</news:publication_date><news:title>One</news:title></news:news></url><url><loc>https://a.org/2</loc></url></urlset>'
    expect(parseNewsSitemap(news)).toEqual([{ url: 'https://a.org/1', title: 'One', publishedAt: '2026-11-19', snippet: '' }])
    expect(sitemapChildren('<sitemapindex><sitemap><loc>https://a.org/news.xml</loc></sitemap></sitemapindex>')).toEqual(['https://a.org/news.xml'])
  })
})

describe('the reader learns a site (recipe)', () => {
  it('first read finds the feed and saves its address; the next read asks that address only, with If-None-Match', async () => {
    const calls: Array<{ url: string; headers?: Record<string, string> }> = []
    const get: PoliteHttp['get'] = async (url, o) => { calls.push({ url, headers: o?.headers }); return url.endsWith('/rss.xml') ? ok(FEED, { etag: '"v1"' }, url) : ok(HOME) }
    const mem = memoryOf(); const scraper = createGenericScraper(SITE, [], mem)
    const first = await scraper.scrape(ctxOf(get))
    expect(first).toMatchObject({ rung: 'feed', health: 'healthy' }); expect(first.items[0]).toMatchObject({ title: 'First news', author: 'Ada' })
    expect(mem.peek().recipe).toMatchObject({ feedUrl: 'https://demo.example.org/rss.xml', rung: 'feed' })
    await mem.patch({ etag: '"v1"' }); calls.length = 0
    const get2: PoliteHttp['get'] = async (url, o) => { calls.push({ url, headers: o?.headers }); return { status: 304, body: '', finalUrl: url, contentType: '' } }
    const second = await scraper.scrape(ctxOf(get2))
    expect(second).toMatchObject({ unchanged: true, health: 'healthy', items: [] }); expect(calls).toEqual([{ url: 'https://demo.example.org/rss.xml', headers: { 'If-None-Match': '"v1"' } }])
  })
  it('a learned address that stops working is dropped and the site is searched again', async () => {
    const mem = memoryOf({ recipe: { feedUrl: 'https://demo.example.org/old.xml', rung: 'feed', learnedAt: Date.parse('2026-11-19T00:00:00Z') } })
    const get: PoliteHttp['get'] = async (url) => (url.endsWith('/old.xml') ? { status: 404, body: '', finalUrl: url, contentType: '' } : url.endsWith('/rss.xml') ? ok(FEED, {}, url) : ok(HOME))
    const out = await createGenericScraper(SITE, [], mem).scrape(ctxOf(get))
    expect(out.items).toHaveLength(1); expect(mem.peek().recipe?.feedUrl).toBe('https://demo.example.org/rss.xml')
  })
  it('a site with articles in structured data is read from them (healthy, structured) and remembered as having no feed', async () => {
    const page = `<html><script type="application/ld+json">[{"@type":"Article","headline":"Story one","url":"/s1","datePublished":"2026-11-18"}]</script></html>`
    const mem = memoryOf(); const asked: string[] = []
    const get: PoliteHttp['get'] = async (url) => { asked.push(url); return url === 'https://demo.example.org/' ? ok(page) : { status: 404, body: '', finalUrl: url, contentType: '' } }
    const out = await createGenericScraper(SITE, [], mem).scrape(ctxOf(get))
    expect(out).toMatchObject({ rung: 'structured', health: 'healthy' }); expect(mem.peek().recipe).toMatchObject({ noFeed: true, rung: 'structured' })
    asked.length = 0; await createGenericScraper(SITE, [], mem).scrape(ctxOf(get))
    expect(asked).toEqual(['https://demo.example.org/']) // no search for feeds or sitemaps for a week
  })
})

describe('the reading rate a site earns', () => {
  const now = Date.parse('2026-11-20T10:00:00Z'); const day = 86_400_000
  it('goes up when most reads find something new, down when none do, and rests after two quiet weeks', () => {
    let st: SiteState = { times: 1 }
    for (let i = 0; i < 10; i++) st = { ...st, ...adapt(st, true, now) }
    expect(st.times).toBe(2)
    for (let i = 0; i < 5; i++) st = { ...st, ...adapt(st, false, now + i) }
    expect(st.times).toBe(1)
    const quiet = { ...st, ...adapt({ ...st, lastNewAt: now - 20 * day }, false, now) }
    expect(quiet.restUntil).toBe(now + 3 * day); expect(awake(quiet, now)).toBe(false); expect(awake(quiet, now + 4 * day)).toBe(true)
  })
  it('the state is saved per site in small files', async () => {
    const files = new Map<string, string>(); const store = createStateStore({ read: async (k) => files.get(k) ?? null, write: async (k, t) => { files.set(k, t) } })
    await store.patch('a/b', { times: 3 }); await store.patch('a/b', { etag: 'x' })
    expect(await store.get('a/b')).toEqual({ times: 3, etag: 'x' }); expect([...files.keys()]).toEqual(['state/a_b.json']); expect(await store.get('none')).toEqual({})
  })
})

describe('the numbers a dashboard reads (stats)', () => {
  it('count the total and the new items by day, slide the days, and are read for many sites at once', async () => {
    const { createStatsStore, nextStats, statsToday } = await import('../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper')
    const at = (d: string): number => Date.parse(`${d}T10:00:00`)
    const run = (d: string, newItems: number) => ({ at: at(d), outcome: 'ok' as const, rung: 'feed' as const, items: 5, newItems, durationMs: 10 })
    const a = nextStats(null, run('2026-11-19', 3), 3, 'healthy'); expect(a).toMatchObject({ total: 3, new7d: [3, 0, 0, 0, 0, 0, 0], lastNewAt: at('2026-11-19') })
    const b = nextStats(a, run('2026-11-19', 2), 5, 'healthy'); expect(b.new7d[0]).toBe(5)
    const c = nextStats(b, run('2026-11-21', 0), 5, 'degraded'); expect(c.new7d).toEqual([0, 0, 5, 0, 0, 0, 0]); expect(c).toMatchObject({ health: 'degraded', lastNewAt: at('2026-11-19') })
    expect(statsToday(c, at('2026-11-30')).new7d).toEqual([0, 0, 0, 0, 0, 0, 0])
    const files = new Map<string, string>(); const store = createStatsStore({ read: async (k) => files.get(k) ?? null, write: async (k, t) => { files.set(k, t) } })
    await store.record('s1', run('2026-11-19', 4), 4, 'healthy')
    expect(Object.keys(await store.many(['s1', 'never'], at('2026-11-19')))).toEqual(['s1'])
  })
})

describe('hints written by hand', () => {
  it('a feed address given by hand is read at once (one request), also when nothing was learned yet', async () => {
    const asked: string[] = []; const mem = memoryOf()
    const get: PoliteHttp['get'] = async (url) => { asked.push(url); return ok(FEED, { etag: '"h1"' }, url) }
    const out = await createGenericScraper(SITE, [], mem, { feedUrl: 'https://demo.example.org/blog/feed' }).scrape(ctxOf(get))
    expect(asked).toEqual(['https://demo.example.org/blog/feed']); expect(out).toMatchObject({ rung: 'feed', health: 'healthy' }); expect(out.items).toHaveLength(1)
    expect(mem.peek().recipe).toMatchObject({ feedUrl: 'https://demo.example.org/blog/feed' }); expect(mem.peek().etag).toBe('"h1"')
  })
  it('a hint whose feed stopped working falls back to the search for a feed', async () => {
    const get: PoliteHttp['get'] = async (url) => (url.endsWith('/blog/feed') ? { status: 404, body: '', finalUrl: url, contentType: '' } : url.endsWith('/rss.xml') ? ok(FEED, {}, url) : ok(HOME))
    const out = await createGenericScraper(SITE, [], memoryOf(), { feedUrl: 'https://demo.example.org/blog/feed' }).scrape(ctxOf(get))
    expect(out.items).toHaveLength(1)
  })
  it('the hints file matches the registry: a reason only where the site is blocked or tool only, feed addresses are https, rates are sane', async () => {
    const { registry } = await import('../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper')
    const hints = (await import('../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/hints.json')).default.sites as Record<string, { feedUrl?: string; reason?: string; schedule?: { timesPerDay: number; windowStartHour: number; windowEndHour: number }; latestN?: number }>
    const status = new Map(registry.sites.map((s) => [s.id, s.status]))
    for (const [id, h] of Object.entries(hints)) {
      expect(status.has(id), id).toBe(true)
      if (h.reason) { expect(['blocked', 'tool'], id).toContain(status.get(id)); expect(h.feedUrl ?? h.schedule, id).toBeUndefined() } else expect(['blocked', 'tool'], id).not.toContain(status.get(id))
      if (h.feedUrl) expect(h.feedUrl.startsWith('https://'), id).toBe(true)
      if (h.schedule) { expect(h.schedule.timesPerDay).toBeGreaterThanOrEqual(1); expect(h.schedule.timesPerDay).toBeLessThanOrEqual(24); expect(h.schedule.windowEndHour).toBeGreaterThan(h.schedule.windowStartHour) }
    }
    for (const id of ['ads-google-com', 'sparktoro-com', 'trendhunter-com']) expect(status.get(id)).toBe('blocked')
    for (const id of ['alsoasked-com', 'answerthepublic-com']) expect(status.get(id)).toBe('tool')
    for (const id of ['trends-google-com', 'pageviews-wmcloud-org']) expect(status.get(id)).toBe('custom')
  })
})

describe('several feeds of one website', () => {
  it('reads all the feeds of a website and merges them without repeats', async () => {
    const F2 = FEED.replace('First news', 'Second news').replace('https://demo.example.org/a', 'https://demo.example.org/b')
    const get: PoliteHttp['get'] = async (url) => ok(url.endsWith('/a.xml') ? FEED : url.endsWith('/b.xml') ? F2 : '', {}, url)
    const out = await createGenericScraper(SITE, [], memoryOf(), { feedUrls: ['https://demo.example.org/a.xml', 'https://demo.example.org/b.xml', 'https://demo.example.org/a.xml'] }).scrape(ctxOf(get))
    expect(out).toMatchObject({ rung: 'feed', health: 'healthy' }); expect(out.items.map((i) => i.title).sort()).toEqual(['First news', 'Second news'])
  })
})
