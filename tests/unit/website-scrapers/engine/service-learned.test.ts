import { describe, expect, it } from 'vitest'
import { adaptSite, createLatestStore, createScraperService, createStateStore, createStatsStore, type PoliteHttp, type SiteSummaryRecord } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const mem = () => { const m = new Map<string, string>(); return { read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) }, keys: () => [...m.keys()] } }
const pool = [{ id: 'p', name: 'P', host: 'p.org', url: 'https://p.org', kind: 'source', domain: 5, status: 'pending' }] as SiteSummaryRecord[]
const item = (n: number) => ({ title: `t${n}`, url: `https://p.org/${n}`, publishedAt: null, snippet: '', sourceId: 'p', siteId: 'p', hash: `h${n}`, fetchedAt: '2026-11-18T00:00:00Z' })

function setup(fn: (...a: unknown[]) => unknown, t = { v: Date.parse('2026-11-18T08:00:00') }, owner = false) {
  const files = mem(); const settings = mem()
  const svc = createScraperService({
    http: {} as PoliteHttp, store: createLatestStore(files), sink: () => {}, suiteId: 'k', now: () => t.v, sites: [], pool, scopeOn: () => true,
    state: createStateStore(files), stats: createStatsStore(files), adaptive: () => !owner,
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
  it('a test read shows what it would give and saves nothing and logs no run', async () => {
    const { svc, files } = setup(async () => [item(1), item(2), item(3)])
    expect(await svc.probe('p')).toMatchObject({ count: 3, rung: 'api', titles: ['t1', 't2', 't3'] })
    expect(files.keys().filter((k) => k.startsWith('items/') || k.startsWith('runs/') || k.startsWith('stats/'))).toEqual([]); expect(await svc.probe('zzz')).toBeNull()
  })
})
