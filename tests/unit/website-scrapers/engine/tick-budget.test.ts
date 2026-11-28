import { describe, expect, it } from 'vitest'
import {
  createHostCap,
  createTokenBucket,
  tick,
  type SiteSummaryRecord,
  type TickCtx
} from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const mkSite = (id: string, host = `${id}.com`, domain = 3000): SiteSummaryRecord => ({
  id, name: id, host, url: `https://${host}/feed`, kind: 'source', domain, status: 'pending'
})

function makeCtx(pool: SiteSummaryRecord[], opts: { perMinute?: number; now?: number; modeOf?: (id: string) => 'daily' | 'weekly' } = {}) {
  let now = opts.now ?? Date.parse('2026-11-18T12:00:00Z')
  const bucket = createTokenBucket(opts.perMinute ?? 30, () => now)
  const cap = createHostCap(2)
  const hostById = new Map(pool.map((s) => [s.id, s.host]))
  const enqueued: string[] = []
  const ctx: TickCtx = {
    sites: [],
    pool,
    store: { runs: async () => [], items: async () => [], addRun: async () => undefined, latest: async () => [], prune: async () => 0 } as never,
    scopeOn: () => true,
    loadOff: async () => new Set(),
    running: new Set(),
    enqueue: (id) => { enqueued.push(id) },
    claim: (id) => {
      if (bucket.available() <= 0) return false
      const h = hostById.get(id) ?? id
      if (!cap.tryAcquire(h)) return false
      if (!bucket.tryTake()) { cap.release(h); return false }
      return true
    },
    modeOf: opts.modeOf ?? (() => 'daily'),
    plan: () => ({ timesPerDay: 1, windowStartHour: 0, windowEndHour: 24 }),
    awake: async () => true,
    startedAt: now - 86_400_000,
    now: () => now
  }
  return {
    ctx,
    enqueued,
    advance: (ms: number, releaseHosts = true) => {
      if (releaseHosts) {
        for (const id of enqueued) cap.release(hostById.get(id) ?? id)
      }
      enqueued.length = 0
      now += ms
    }
  }
}

describe('tick rate budget and host cap fairness', () => {
  it('budget is never exceeded across multiple ticks', async () => {
    const pool = Array.from({ length: 200 }, (_, i) => mkSite(`jb-s${i}`))
    const { ctx, enqueued, advance } = makeCtx(pool)
    expect(await tick(ctx)).toBe(30)
    expect(enqueued).toHaveLength(30)
    advance(60_000)
    expect(await tick(ctx)).toBe(30)
    advance(60_000)
    expect(await tick(ctx)).toBe(30)
  })

  it('schedules daily before weekly when budget is tight', async () => {
    const daily = Array.from({ length: 50 }, (_, i) => mkSite(`jb-d${i}`))
    const weekly = Array.from({ length: 50 }, (_, i) => mkSite(`wc-w${i}`, `wc-${i}.com`, 2000))
    const { ctx, enqueued } = makeCtx([...weekly, ...daily], {
      modeOf: (id) => (id.startsWith('jb-') ? 'daily' : 'weekly')
    })
    expect(await tick(ctx)).toBe(30)
    expect(enqueued.every((id) => id.startsWith('jb-'))).toBe(true)
  })

  it('host cap fairness prevents 5000 GDELT sites from starving 50 other hosts', async () => {
    const gdelt = Array.from({ length: 5000 }, (_, i) => mkSite(`cn-g${i}`, 'api.gdeltproject.org'))
    const others = Array.from({ length: 50 }, (_, i) => mkSite(`jb-o${i}`, `host-${i}.org`))
    const { ctx, enqueued, advance } = makeCtx([...gdelt, ...others])

    await tick(ctx)
    const gdeltFirst = enqueued.filter((id) => id.startsWith('cn-')).length
    const othersFirst = enqueued.filter((id) => id.startsWith('jb-')).length
    expect(gdeltFirst).toBeLessThanOrEqual(2)
    expect(othersFirst).toBe(28)

    // Remaining 22 others finish on tick 2
    const doneOthers = new Set(enqueued.filter((id) => id.startsWith('jb-')))
    const remainingPool = [...gdelt, ...others.filter((o) => !doneOthers.has(o.id))]
    ctx.pool = remainingPool
    advance(60_000)
    await tick(ctx)
    for (const id of enqueued) if (id.startsWith('jb-')) doneOthers.add(id)
    expect(doneOthers.size).toBe(50)
  })
})
