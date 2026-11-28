import { describe, expect, it } from 'vitest'
import {
  adaptSite,
  createLatestStore,
  createScraperService,
  createStateStore,
  type PoliteHttp,
  type SiteSummaryRecord
} from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const mem = () => { const m = new Map<string, string>(); return { read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) } } }
const sites = [{ id: 'a', name: 'A', host: 'a.com', url: 'https://a.com', kind: 'job', domain: null, status: 'custom' }] as SiteSummaryRecord[]
const item = (n: number) => ({ title: `t${n}`, url: `https://a.com/${n}`, publishedAt: null, snippet: '', sourceId: 'a', siteId: 'a', hash: `h${n}`, fetchedAt: '2026-11-18T00:00:00Z' })

function setup(fn: (...a: unknown[]) => unknown, t = { v: Date.parse('2026-11-18T08:00:00') }) {
  const settings = mem()
  const svc = createScraperService({
    http: {} as PoliteHttp, store: createLatestStore(mem()), sink: () => {}, suiteId: 'job-scrapers', now: () => t.v, sites,
    load: async (id) => adaptSite(id, { default: fn }), settings: { read: () => settings.read('s'), write: (x) => settings.write('s', x) }
  })
  return { svc, t }
}

describe('scraper service', () => {
  it('lists a never-run site as degraded "Not run yet", runs it on demand and shows the items', async () => {
    const { svc } = setup(async () => [item(1), item(2)])
    expect((await svc.list())[0]).toMatchObject({ id: 'a', enabled: true, lastRun: null, itemCount: 0 })
    expect(await svc.runNow('a')).toMatchObject({ outcome: 'ok', items: 2, newItems: 2 })
    expect((await svc.list())[0]).toMatchObject({ itemCount: 2, health: { health: 'healthy' } })
    expect(await svc.items('a')).toHaveLength(2)
  })
  it('reports a blocked response as blocked, not as an empty success', async () => {
    const { svc } = setup(async () => ({ items: [], blocked: 'HTTP 429' }))
    expect(await svc.runNow('a')).toMatchObject({ outcome: 'blocked' })
  })
  it('an unknown site is not run', async () => {
    expect(await setup(async () => []).svc.runNow('zzz')).toBeNull()
  })
  it('a switched-off site is not scheduled, a due one is', async () => {
    const { svc, t } = setup(async () => [item(1)])
    expect(await svc.tick()).toBe(0)
    t.v += 3 * 86_400_000
    expect(await svc.tick()).toBe(1)
    await svc.setEnabled('a', false)
    expect(await svc.tick()).toBe(0)
    expect((await svc.list())[0]!.enabled).toBe(false)
  })
  it('switched off wins: a site in retrying(2) that is switched off is never enqueued and keeps its ladder state', async () => {
    const io = mem()
    const state = createStateStore(io)
    const ladderState = { kind: 'retrying' as const, round: 2 as const, at: Date.parse('2026-11-18T00:00:00Z'), reason: 'HTTP 500' }
    await state.patch('a', { ladder: ladderState })
    const settings = mem()
    const t = { v: Date.parse('2026-11-20T08:00:00Z') }
    const svc = createScraperService({
      http: {} as PoliteHttp, store: createLatestStore(mem()), state, sink: () => {}, suiteId: 'job-scrapers', now: () => t.v, sites,
      load: async (id) => adaptSite(id, { default: async () => [item(1)] }),
      settings: { read: () => settings.read('s'), write: (x) => settings.write('s', x) }
    })
    await svc.setEnabled('a', false)
    expect(await svc.tick()).toBe(0)
    expect((await state.get('a')).ladder).toEqual(ladderState)
  })
})
