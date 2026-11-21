import { describe, expect, it } from 'vitest'
import { RobotsDenied, createLatestStore, runSite, type PoliteHttp, type ScrapeOutcome, type SiteConfig, type SiteRecord, type SiteScraper, type SourceRecord } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'
import type { TraceEvent } from '../../../../src/shared/trace'

const mem = () => { const m = new Map<string, string>(); return { read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) } } }
const site = { id: 'x', latestN: 5 } as SiteRecord
const source = { id: 'x-1' } as SourceRecord
const config = { id: 'x', method: 'api' } as SiteConfig
const http = {} as PoliteHttp
const it1 = { title: 't', url: 'https://x/1', publishedAt: null, snippet: '', sourceId: 'x-1', siteId: 'x', hash: 'h1', fetchedAt: '2026-11-18T00:00:00Z' }

function setup(scrape: SiteScraper['scrape']) {
  const events: TraceEvent[] = []
  const store = createLatestStore(mem())
  const run = () => runSite({ http, store, sink: (e) => events.push(e), now: () => 1000 }, { site, source, config, scraper: { id: 'x', scrape }, suiteId: 'job-scrapers', cardId: 'k1' })
  return { events, store, run }
}

describe('runSite', () => {
  it('stores the items, logs the run and writes exactly one ok trace event', async () => {
    const s = setup(async (): Promise<ScrapeOutcome> => ({ items: [it1], rung: 'api', health: 'healthy' }))
    const run = await s.run()
    expect(run).toMatchObject({ outcome: 'ok', rung: 'api', items: 1, newItems: 1 })
    expect((await s.store.items('x-1'))).toHaveLength(1)
    expect((await s.store.runs('x'))).toHaveLength(1)
    expect(s.events).toHaveLength(1)
    expect(s.events[0]).toMatchObject({ event: 'website-scrapers.run', outcome: 'ok', suiteId: 'job-scrapers', cardId: 'k1', controller: 'website-scrapers' })
    expect(s.events[0]!.meta).toMatchObject({ siteId: 'x', sourceId: 'x-1' })
  })
  it('a blocked result is a blocked run with the reason, and nothing is stored', async () => {
    const s = setup(async () => ({ items: [], rung: 'api', health: 'blocked', reason: 'HTTP 403' }))
    expect(await s.run()).toMatchObject({ outcome: 'blocked', reason: 'HTTP 403' })
    expect(await s.store.items('x-1')).toEqual([])
    expect(s.events).toHaveLength(1); expect(s.events[0]!.outcome).toBe('denied')
  })
  it('zero items is an empty run and an error event, never a success', async () => {
    const s = setup(async () => ({ items: [], rung: 'feed', health: 'degraded' }))
    expect(await s.run()).toMatchObject({ outcome: 'empty', items: 0 })
    expect(s.events[0]!.outcome).toBe('error')
  })
  it('a feed that answers properly with nothing new is a quiet ok run (not empty, not broken); one that comes with a reason (nothing could be read) stays empty', async () => {
    let first = true
    const s = setup(async (): Promise<ScrapeOutcome> => { const items = first ? [it1] : []; first = false; return { items, rung: 'feed', health: 'healthy' } })
    await s.run()
    expect(await s.run()).toMatchObject({ outcome: 'ok', items: 0, reason: 'The feed answered and has nothing new right now.' })
    const never = setup(async () => ({ items: [], rung: 'feed', health: 'degraded', reason: 'The feed could not be parsed.' }))
    expect(await never.run()).toMatchObject({ outcome: 'empty' })
  })
  it('robots denial becomes a blocked run, other errors become an error run; neither throws', async () => {
    const a = setup(async () => { throw new RobotsDenied('Disallow: /api') })
    expect(await a.run()).toMatchObject({ outcome: 'blocked', reason: 'robots.txt Disallow: /api' })
    const b = setup(async () => { throw new Error('boom') })
    expect(await b.run()).toMatchObject({ outcome: 'error', reason: 'boom' })
    expect(b.events).toHaveLength(1); expect(b.events[0]!.outcome).toBe('error')
  })
})
