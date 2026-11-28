import type { TraceDeps } from '../../../../shared/trace'
import { deriveHealth, type HealthResult, type RunRecord } from '../health'
import { nextRunAfter, type Schedule } from '../schedule/plan'
import type { StateStore } from '../state/site-state'
import { createArchive } from './archive'
import { DEFAULT_SCHEDULE, createLearned } from './learned'
import type { HistoryStore } from '../store/history'
import type { HealthLogStore } from '../store/health-log'
import type { StatsStore } from './stats'
import type { ScraperStore } from '../store/latest'
import type { PoliteHttp, ScrapeItem, SiteRecord, SiteScraper, SiteSummaryRecord, SourceRecord } from '../types'
import { poolViews } from './pool-views'
import { probeSite } from './probe'
import { createRunQueue, PARALLEL_SITES } from './queue'
import { createBudgetClaim } from './budget'
import { modeOf } from './mode'
import { tick as runTick } from './tick'
import { runSite } from './run-site'

export { DEFAULT_SCHEDULE }
export interface SiteRow extends SiteSummaryRecord {
  enabled: boolean; running: boolean; health: HealthResult; lastRun: RunRecord | null; nextRunAt: number; itemCount: number
}
export interface ServiceDeps {
  http: PoliteHttp; store: ScraperStore; sink: TraceDeps['sink']; suiteId: string; now?: () => number
  sites: readonly SiteSummaryRecord[]
  /** Sites with no scraper of their own (read by the generic reader): run only while `scopeOn` says so. */
  pool?: readonly SiteSummaryRecord[]
  /** Websites that are shown (their control page says why) but never read: blocked ones and tools with no public data. */
  idle?: readonly SiteSummaryRecord[]
  scopeOn?: (siteId: string) => boolean
  /** Is a website listed in this domain? Default: only where it is registered. */
  inDomain?: (siteId: string, domain: number) => boolean
  /** Websites some card follows: they are read first. */
  followed?: () => Promise<ReadonlySet<string>>
  /** How often a website is read (the schedule machine); the default rule when absent. */
  scheduleOf?: (siteId: string) => Schedule
  /** What the reader has learned about each site (feed address, reading rate); with it a site's rate follows how often it has news, wherever `adaptive` says the owner has no rule of their own. */
  state?: StateStore; adaptive?: (siteId: string) => boolean
  /** How many items a site keeps (50 by default for a website read by the generic reader). */
  latestOf?: (siteId: string) => number | undefined
  /** The numbers of each site for the dashboards, updated after every run. */
  stats?: StatsStore
  /** Everything every read found, kept by day (what the dashboard shows for a chosen day). */
  history?: HistoryStore; healthLog?: HealthLogStore
  /** Small saved settings (which sites are switched off). */
  load(siteId: string): Promise<SiteScraper>
  settings: { read(): Promise<string | null>; write(text: string): Promise<void> }
  hostOf?: (siteId: string) => string; perMinute?: number; hostCap?: Record<string, number>
}

/** The read-only engine behind the control page: list sites, run one now, see runs and items, switch a site off. */
export function createScraperService(deps: ServiceDeps) {
  const now = deps.now ?? Date.now; const startedAt = now(); const running = new Set<string>()
  const byId = new Map([...deps.sites, ...(deps.pool ?? []), ...(deps.idle ?? [])].map((s) => [s.id, s])); const idleIds = new Set((deps.idle ?? []).map((s) => s.id)); const budget = createBudgetClaim(deps.perMinute ?? 30, deps.hostCap, deps.hostOf ?? ((id: string) => byId.get(id)?.host || id), now)
  const learned = createLearned({ state: deps.state, adaptive: deps.adaptive, scheduleOf: deps.scheduleOf, now }); const plan = (id: string): Schedule => learned.plan(id); const poolIds = new Set((deps.pool ?? []).map((s) => s.id))
  const rowOf = async (s: SiteSummaryRecord, enabled: boolean): Promise<SiteRow> => {
    const runs = await deps.store.runs(s.id)
    return { ...s, enabled, running: running.has(s.id), health: deriveHealth(runs), lastRun: runs[0] ?? null,
      nextRunAt: nextRunAfter(s.id, plan(s.id), runs[0]?.at ?? startedAt), itemCount: (await deps.store.items(s.id)).length }
  }
  let off: Set<string> | null = null
  const loadOff = async (): Promise<Set<string>> => {
    if (off) return off
    try { off = new Set(JSON.parse((await deps.settings.read()) ?? '[]') as string[]) } catch { off = new Set() }
    return off
  }
  const runOne = async (siteId: string): Promise<void> => {
    const s = byId.get(siteId)
    if (!s || idleIds.has(siteId) || running.has(siteId)) return
    running.add(siteId)
    try {
      const scraper = await deps.load(siteId)
      const site = { ...s, schedule: plan(s.id), latestN: deps.latestOf?.(s.id) ?? (poolIds.has(s.id) ? 50 : 100), killSwitch: false, sources: [] } as unknown as SiteRecord
      const source = { id: siteId, name: s.name, url: s.url } as unknown as SourceRecord
      const run = await runSite({ http: deps.http, store: deps.store, sink: deps.sink, now, stats: deps.stats, history: deps.history, state: deps.state, healthLog: deps.healthLog }, { site, source, config: { id: siteId, method: 'api' }, scraper, suiteId: deps.suiteId })
      await learned.after(siteId, run)
    } catch (e) {
      await deps.store.addRun(siteId, { at: now(), outcome: 'error', rung: null, items: 0, newItems: 0, durationMs: 0, reason: e instanceof Error ? e.message : String(e) })
    } finally { running.delete(siteId); budget.release(siteId) }
  }
  const queue = createRunQueue(runOne, PARALLEL_SITES)
  return {
    async list(): Promise<SiteRow[]> {
      const disabled = await loadOff()
      return Promise.all(deps.sites.map((s) => rowOf(s, !disabled.has(s.id))))
    },
    /** The rows of one domain's websites (for the control page); `enabled` is the global scope. */
    async listDomain(domain: number): Promise<SiteRow[]> {
      return Promise.all([...byId.values()].filter((s) => s.kind === 'source' && (deps.inDomain ? deps.inDomain(s.id, domain) : s.domain === domain)).map((s) => rowOf(s, deps.scopeOn?.(s.id) ?? false)))
    },
    /** Manual run: goes ahead of scheduled ones; resolves when that site has finished. */
    async runNow(siteId: string): Promise<RunRecord | null> {
      if (!byId.has(siteId)) return null
      queue.enqueue(siteId, 'manual'); await queue.idle()
      return (await deps.store.runs(siteId))[0] ?? null
    },
    /** Read these websites now, ahead of the scheduled ones (only ones the service knows). Returns how many were queued. */
    refresh(ids: readonly string[]): number { const known = ids.filter((id) => byId.has(id)); known.forEach((id) => queue.enqueue(id, 'manual')); return known.length },
    ...poolViews({ pool: deps.pool ?? [], on: (id) => deps.scopeOn?.(id) ?? false, runs: (id) => deps.store.runs(id), plan, now }),
    ...createArchive({ store: deps.store, history: deps.history, stats: deps.stats, now }),
    runs: (siteId: string): Promise<RunRecord[]> => deps.store.runs(siteId),
    probe: (siteId: string) => { const s = byId.get(siteId); return s ? probeSite({ load: deps.load, http: deps.http, now }, s, plan(siteId)) : Promise.resolve(null) },
    /** Everything the control page of one website shows: its row, numbers, what the reader learned and the schedule in force. */
    async detail(siteId: string) {
      const s = byId.get(siteId); const row = s && await rowOf(s, poolIds.has(siteId) ? deps.scopeOn?.(siteId) ?? false : !(await loadOff()).has(siteId))
      return row ? { row, stats: (await deps.stats?.get(siteId)) ?? null, learned: await learned.of(siteId), plan: plan(siteId), adaptive: deps.adaptive?.(siteId) ?? false } : null
    },
    items: (siteId: string): Promise<ScrapeItem[]> => deps.store.items(siteId),
    async setEnabled(siteId: string, on: boolean): Promise<void> {
      const d = await loadOff(); if (on) d.delete(siteId); else d.add(siteId)
      await deps.settings.write(JSON.stringify([...d]))
    },
    /** One scheduler step (see `tick.ts`). */
    tick: (): Promise<number> => runTick({ sites: deps.sites, pool: deps.pool ?? [], store: deps.store, scopeOn: deps.scopeOn, followed: deps.followed, loadOff, running, enqueue: (id) => queue.enqueue(id, 'scheduled'), claim: budget.claim, modeOf: (id) => { const s = byId.get(id); return s ? modeOf(s) : 'daily' }, ladderOf: deps.state ? async (id) => (await deps.state!.get(id)).ladder : undefined, plan, awake: (id) => learned.awake(id), startedAt, now }),
    stop: (): void => queue.stop()
  }
}
export type ScraperService = ReturnType<typeof createScraperService>
