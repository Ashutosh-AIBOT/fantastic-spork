import type { Schedule } from '../schedule/plan'
import { nextRunAfter } from '../schedule/plan'
import type { ScraperStore } from '../store/latest'
import type { SiteSummaryRecord } from '../types'
import { isReadable, nextRetryAt, type LadderState } from './ladder'
import { modeOf as defaultModeOf, type Mode } from './mode'

const DAY = 86_400_000
export interface TickCtx {
  sites: readonly SiteSummaryRecord[]; pool: readonly SiteSummaryRecord[]; store: ScraperStore
  scopeOn?: (siteId: string) => boolean; followed?: () => Promise<ReadonlySet<string>>
  loadOff: () => Promise<Set<string>>; running: ReadonlySet<string>; enqueue: (siteId: string) => void
  claim?: (siteId: string) => boolean; modeOf?: (siteId: string) => Mode; ladderOf?: (siteId: string) => Promise<LadderState | undefined>
  plan: (siteId: string) => Schedule; awake: (siteId: string) => Promise<boolean>; startedAt: number; now: () => number
}

/** One scheduler step: collects due sites, orders daily -> weekly -> never-run (followed first), and claims within the 30/min budget and per-host cap. */
export async function tick(c: TickCtx): Promise<number> {
  const disabled = await c.loadOff()
  const mine = (await c.followed?.()) ?? new Set<string>()
  const getMode = c.modeOf ? (s: SiteSummaryRecord) => c.modeOf!(s.id) : defaultModeOf
  const claim = c.claim ?? (() => true)
  const due: Array<{ id: string; tier: number; followed: boolean }> = []

  for (const s of c.sites) {
    if (disabled.has(s.id) || c.running.has(s.id)) continue
    const last = (await c.store.runs(s.id))[0]?.at ?? c.startedAt
    if (nextRunAfter(s.id, c.plan(s.id), last) <= c.now()) due.push({ id: s.id, tier: 0, followed: mine.has(s.id) })
  }

  for (const s of c.pool) {
    if (!c.scopeOn?.(s.id) || c.running.has(s.id)) continue
    if (!(await c.awake(s.id))) continue
    const ladder = await c.ladderOf?.(s.id)
    if (!isReadable(ladder)) continue
    const retryAt = ladder ? nextRetryAt(ladder) : null
    if (retryAt !== null) {
      if (retryAt <= c.now()) due.push({ id: s.id, tier: getMode(s) === 'daily' ? 0 : 1, followed: mine.has(s.id) })
      continue
    }
    const runs = await c.store.runs(s.id)
    const last = runs[0]?.at
    const mode = getMode(s)
    if (last === undefined) {
      due.push({ id: s.id, tier: mode === 'daily' ? 2 : 3, followed: mine.has(s.id) })
      continue
    }
    if (runs[0].outcome === 'blocked' && c.now() - last < 7 * DAY) continue
    if (runs.length >= 5 && runs.slice(0, 5).every((r) => r.outcome !== 'ok') && c.now() - last < (runs.slice(0, 5).every((r) => /No feed and no headlines/.test(r.reason ?? '')) ? 7 * DAY : DAY)) continue
    if (nextRunAfter(s.id, c.plan(s.id), last) <= c.now()) {
      due.push({ id: s.id, tier: mode === 'daily' ? 0 : 1, followed: mine.has(s.id) })
    }
  }

  due.sort((a, b) => (a.tier - b.tier) || (Number(b.followed) - Number(a.followed)))
  let queued = 0
  for (const item of due) {
    if (!claim(item.id)) continue
    c.enqueue(item.id)
    queued++
  }
  return queued
}
