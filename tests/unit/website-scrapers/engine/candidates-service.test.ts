import { describe, expect, it } from 'vitest'
import { createLatestStore, createScraperService, type PoliteHttp, type SiteSummaryRecord } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const mem = () => { const m = new Map<string, string>(); return { read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) } } }
const pool = ['a', 'b', 'c'].map((id): SiteSummaryRecord => ({ id, name: id.toUpperCase(), host: `${id}.org`, url: `https://${id}.org`, kind: 'source', domain: 3, status: 'pending' }))

describe('service.candidates', () => {
  it('lists only switched-on sites that keep falling back to headlines', async () => {
    const store = createLatestStore(mem())
    const run = (rung: 'listing' | 'feed') => ({ at: 1, outcome: 'ok' as const, rung, items: 3, newItems: 0, durationMs: 1 })
    for (const id of ['a', 'b', 'c']) for (let i = 0; i < 2; i++) await store.addRun(id, run(id === 'c' ? 'feed' : 'listing'))
    const svc = createScraperService({ http: {} as PoliteHttp, store, sink: () => {}, suiteId: 'x', sites: [], pool, scopeOn: (id) => id !== 'b', load: async () => { throw new Error('n/a') }, settings: { read: async () => null, write: async () => undefined } })
    expect((await svc.candidates()).map((c) => c.id)).toEqual(['a'])
  })
})
