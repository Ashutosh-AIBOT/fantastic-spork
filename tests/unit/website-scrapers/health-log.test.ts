import { describe, expect, it } from 'vitest'
import {
  adaptSite,
  createHealthLog,
  createLatestStore,
  createStateStore,
  createStatsStore,
  runSite,
  type PoliteHttp,
  type SiteRecord,
  type SourceRecord
} from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const mem = () => {
  const m = new Map<string, string>()
  return {
    read: async (k: string) => m.get(k) ?? null,
    write: async (k: string, t: string) => { m.set(k, t) }
  }
}

describe('health log and stats ladder summary', () => {
  it('append keeps newest first and keeps only 200', async () => {
    const log = createHealthLog(mem())
    for (let i = 0; i < 210; i++) {
      await log.append('s1', { at: 1000 + i, kind: 'read', ok: true, count: i })
    }
    const entries = await log.read('s1', 250)
    expect(entries).toHaveLength(200)
    expect(entries[0]?.at).toBe(1209)
    expect(entries[199]?.at).toBe(1010)
  })

  it('unknown site reads []', async () => {
    const log = createHealthLog(mem())
    expect(await log.read('does-not-exist')).toEqual([])
  })

  it('run-site writes one read entry per run and one ladder entry per change, and stats carries ladder summary', async () => {
    const io = mem()
    const store = createLatestStore(io)
    const state = createStateStore(io)
    const stats = createStatsStore(io)
    const healthLog = createHealthLog(io)
    const site = { id: 's1', name: 'S1', host: 's1.com', url: 'https://s1.com', kind: 'source', domain: 3000, status: 'pending', schedule: { timesPerDay: 1, windowStartHour: 6, windowEndHour: 22 }, latestN: 50, killSwitch: false, sources: [] } as unknown as SiteRecord
    const source = { id: 's1', name: 'S1', url: 'https://s1.com' } as unknown as SourceRecord

    await runSite(
      { http: {} as PoliteHttp, store, sink: () => {}, now: () => 10_000, stats, state, healthLog },
      { site, source, config: { id: 's1', method: 'api' }, scraper: adaptSite('s1', { default: async () => { throw new Error('HTTP 500') } }), suiteId: 'job-scrapers' }
    )

    const entries = await healthLog.read('s1')
    expect(entries.filter((e) => e.kind === 'read')).toHaveLength(1)
    expect(entries.filter((e) => e.kind === 'ladder')).toHaveLength(1)
    expect(entries.find((e) => e.kind === 'ladder')).toMatchObject({ from: 'reading', to: 'retrying', reason: 'HTTP 500' })

    const st = await stats.get('s1')
    expect(st?.ladder).toEqual({ kind: 'retrying', round: 1, reason: 'HTTP 500' })
  })
})
