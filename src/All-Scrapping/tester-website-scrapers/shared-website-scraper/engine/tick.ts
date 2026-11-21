import type { Schedule } from '../schedule/plan'
import { nextRunAfter } from '../schedule/plan'
import type { ScraperStore } from '../store/latest'
import type { SiteSummaryRecord } from '../types'

const BOOT_PER_TICK = 25
const DAY = 86_400_000
export interface TickCtx {
  sites: readonly SiteSummaryRecord[]; pool: readonly SiteSummaryRecord[]; store: ScraperStore
  scopeOn?: (siteId: string) => boolean; followed?: () => Promise<ReadonlySet<string>>
  loadOff: () => Promise<Set<string>>; running: ReadonlySet<string>; enqueue: (siteId: string) => void
  plan: (siteId: string) => Schedule; awake: (siteId: string) => Promise<boolean>; startedAt: number; now: () => number
}

/** One scheduler step: queue every enabled site whose planned slot has passed since its last run (a never-run site waits for its next slot); then the websites that are switched on, the ones a card follows first. */
export async function tick(c: TickCtx): Promise<number> {
  const disabled = await c.loadOff(); let queued = 0; let fresh = 0
  for (const s of c.sites) {
    if (disabled.has(s.id) || c.running.has(s.id)) continue
    const last = (await c.store.runs(s.id))[0]?.at ?? c.startedAt
    if (nextRunAfter(s.id, c.plan(s.id), last) <= c.now()) { c.enqueue(s.id); queued++ }
  }
  const mine = (await c.followed?.()) ?? new Set<string>()
  const ordered = [...c.pool].sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)))
  for (const s of ordered) {
    if (!c.scopeOn?.(s.id) || c.running.has(s.id)) continue
    if (!(await c.awake(s.id))) continue // a site with nothing new for two weeks rests
    const runs = await c.store.runs(s.id)
    const last = runs[0]?.at
    // A site switched on runs soon (a few a minute, so thousands do not start at once).
    if (last === undefined) { if (fresh < BOOT_PER_TICK) { fresh++; c.enqueue(s.id); queued++ } continue }
    // A site that refused (login, check, 403/429) is left alone for a week; one that keeps failing rests a day after five bad runs.
    if (runs[0].outcome === 'blocked' && c.now() - last < 7 * DAY) continue
    if (runs.length >= 5 && runs.slice(0, 5).every((r) => r.outcome !== 'ok') && c.now() - last < (runs.slice(0, 5).every((r) => /No feed and no headlines/.test(r.reason ?? '')) ? 7 * DAY : DAY)) continue // a page with nothing to read (no feed, no headlines) is tried again after a week, not every day
    if (nextRunAfter(s.id, c.plan(s.id), last) <= c.now()) { c.enqueue(s.id); queued++ }
  }
  return queued
}
