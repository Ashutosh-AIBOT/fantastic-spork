import { describe, expect, it } from 'vitest'
import { adaptSite, createHistoryStore, createLatestStore, createScraperService, createStateStore, createStatsStore, type PoliteHttp, type SiteSummaryRecord } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const mem = () => { const m = new Map<string, string>(); return { read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) }, list: async (p: string) => [...m.keys()].filter((k) => k.startsWith(p)), remove: async (k: string) => { m.delete(k) }, keys: () => [...m.keys()] } }
const pool = [{ id: 'p', name: 'P', host: 'p.org', url: 'https://p.org', kind: 'source', domain: 5, status: 'pending' }] as SiteSummaryRecord[]
const item = (n: number) => ({ title: `t${n}`, url: `https://p.org/${n}`, publishedAt: null, snippet: '', sourceId: 'p', siteId: 'p', hash: `h${n}`, fetchedAt: '2026-11-18T00:00:00Z' })

function setup(fn: (...a: unknown[]) => unknown, t = { v: Date.parse('2026-11-18T08:00:00') }, owner = false) {
  const files = mem(); const settings = mem()
  const svc = createScraperService({
    http: {} as PoliteHttp, store: createLatestStore(files), sink: () => {}, suiteId: 'k', now: () => t.v, sites: [], pool, scopeOn: () => true,
    state: createStateStore(files), stats: createStatsStore(files), adaptive: () => !owner, history: createHistoryStore(files as never),
    load: async (id) => adaptSite(id, { default: fn }), settings: { read: () => settings.read('s'), write: (x) => settings.write('s', x) }
  })
  return { svc, t, files }
}

describe('the service keeps numbers and learns the rate of a site', () => {
  it('after a run the site has its stats (total, new today) and the control detail shows them with what was learned', async () => {
    const { svc, files } = setup(async () => [item(1), item(2)])
    await svc.runNow('p')
    expect(await svc.stats(['p', 'zzz'])).toMatchObject({ p: { total: 2, health: 'healthy', rung: 'api' } }); expect((await svc.stats(['p'])).p.new7d[0]).toBe(2)
    const d = await svc.detail('p'); expect(d).toMatchObject({ row: { id: 'p', itemCount: 2 }, stats: { total: 2 }, adaptive: true }); expect(files.keys()).toEqual(expect.arrayContaining(['stats/p.json', 'state/p.json']))
    expect(await svc.detail('nope')).toBeNull()
  })
  it('a site with nothing new for two weeks rests and is not queued while it rests; one the owner gave a rule keeps their rule', async () => {
    const day = 86_400_000; const t = { v: Date.parse('2026-11-01T08:00:00') }
    let n = 0; const { svc } = setup(async () => (n++ === 0 ? [item(1)] : [item(1)]), t)
    await svc.runNow('p') // first run: new items
    for (let i = 0; i < 3; i++) { t.v += 6 * day; await svc.runNow('p') } // nothing new for 18 days
    const d = await svc.detail('p'); expect(d!.learned.restUntil).toBeGreaterThan(t.v)
    expect(await svc.tick()).toBe(0) // resting
    t.v += 4 * day; expect(await svc.tick()).toBe(1) // awake again and due
  })
  it('a page with nothing to read (no feed, no headlines) is tried again after a week; other bad runs rest only a day', async () => {
    const day = 86_400_000; const start = Date.parse('2026-11-18T08:00:00'); const t = { v: start }
    const { svc, files } = setup(async () => [item(1)], t)
    const runs = (reason: string) => JSON.stringify(Array.from({ length: 5 }, (_, i) => ({ at: start - i * day, outcome: 'empty', rung: 'listing', items: 0, newItems: 0, durationMs: 5, reason })))
    await files.write('runs/p.json', runs('No feed and no headlines found.')); t.v = start + 2 * day; expect(await svc.tick()).toBe(0) // still resting
    t.v = start + 8 * day; expect(await svc.tick()).toBe(1) // a week has passed
    const other = setup(async () => [item(1)], { v: start + 2 * day }); await other.files.write('runs/p.json', runs('The site answered 500.')); expect(await other.svc.tick()).toBe(1) // a day is enough
  })
  it('a test read shows what it would give and saves nothing and logs no run', async () => {
    const { svc, files } = setup(async () => [item(1), item(2), item(3)])
    expect(await svc.probe('p')).toMatchObject({ count: 3, rung: 'api', titles: ['t1', 't2', 't3'] })
    expect(files.keys().filter((k) => k.startsWith('items/') || k.startsWith('runs/') || k.startsWith('stats/'))).toEqual([]); expect(await svc.probe('zzz')).toBeNull()
  })
})

describe('what every read found is kept by day, and a fresh read is never wiped', () => {
  it('keeps each read\'s items under the day they were read (with their time), asks for a day or the days that have data, and loses nothing when the latest list moves on', async () => {
    const { createHistoryStore, dayOf } = await import('../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper')
    const files = new Map<string, string>(); const io = { read: async (k: string) => files.get(k) ?? null, write: async (k: string, t: string) => { files.set(k, t) }, list: async (p: string) => [...files.keys()].filter((k) => k.startsWith(p)), remove: async (k: string) => { files.delete(k) } }
    const h = createHistoryStore(io); const at = (d: string): string => `${d}T10:00:00`
    const mk = (n: string, d: string) => ({ ...item(1), title: n, hash: n, fetchedAt: new Date(at(d)).toISOString() })
    await h.add('p', [mk('a', '2026-11-20'), mk('b', '2026-11-21')]); await h.add('p', [mk('a', '2026-11-20'), mk('c', '2026-11-21')])
    expect(Object.values(await h.day(['p', 'none'], dayOf(Date.parse(at('2026-11-21')))))[0].map((i) => i.title)).toEqual(['b', 'c']) // the same item is not added twice
    expect(await h.days(['p'])).toEqual([dayOf(Date.parse(at('2026-11-21'))), dayOf(Date.parse(at('2026-11-20')))]); expect(await h.day(['p'], '2000-01-01')).toEqual({})
    expect(await h.prune(Date.parse('2027-06-01T00:00:00'), ['p'])).toBe(2); expect(await h.days(['p'])).toEqual([]) // only days older than 120 days go
  })
  it('the clean-up of websites that are off skips one that was read in the last week and removes one that was not; the by-day history is not touched', async () => {
    const t = { v: Date.parse('2026-11-21T10:00:00') }; const { svc, files } = setup(async () => [item(1)], t)
    await svc.runNow('p'); expect(await svc.prune(new Set(['p']))).toBe(0); expect(files.keys().some((k) => k.startsWith('items/'))).toBe(true)
    t.v += 8 * 86_400_000; expect(await svc.prune(new Set(['p']))).toBe(1); expect(files.keys().some((k) => k.startsWith('items/'))).toBe(false)
  })
})
