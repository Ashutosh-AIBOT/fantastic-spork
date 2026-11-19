import type { TraceDeps } from '../../../../shared/trace'
import { deriveHealth, type HealthResult, type RunRecord } from '../health'
import { nextRunAfter, type Schedule } from '../schedule/plan'
import type { ScraperStore } from '../store/latest'
import type { PoliteHttp, ScrapeItem, SiteRecord, SiteScraper, SiteSummaryRecord, SourceRecord } from '../types'
import { readerNeed, type ReaderNeed } from './candidates'
import { createRunQueue } from './queue'
import { runSite } from './run-site'

const BOOT_PER_TICK = 25
export const DEFAULT_SCHEDULE: Schedule = { timesPerDay: 3, windowStartHour: 6, windowEndHour: 22 }
export interface SiteRow extends SiteSummaryRecord {
  enabled: boolean; running: boolean; health: HealthResult; lastRun: RunRecord | null; nextRunAt: number; itemCount: number
}
export interface ServiceDeps {
  http: PoliteHttp; store: ScraperStore; sink: TraceDeps['sink']; suiteId: string; now?: () => number
  sites: readonly SiteSummaryRecord[]
  /** Sites with no scraper of their own (read by the generic reader): run only while `scopeOn` says so. */
  pool?: readonly SiteSummaryRecord[]
  scopeOn?: (siteId: string) => boolean
  /** Websites some card follows: they are read first. */
  followed?: () => Promise<ReadonlySet<string>>
  /** Loads a site's own scraper by id (the generated door); throws when the site has none. */
  load(siteId: string): Promise<SiteScraper>
  /** Small saved settings (which sites are switched off). */
  settings: { read(): Promise<string | null>; write(text: string): Promise<void> }
}

/** The read-only engine behind the control page: list sites, run one now, see runs and items, switch a site off. */
export function createScraperService(deps: ServiceDeps) {
  const now = deps.now ?? Date.now
  const startedAt = now()
  const running = new Set<string>()
  const byId = new Map([...deps.sites, ...(deps.pool ?? [])].map((s) => [s.id, s]))
  const poolIds = new Set((deps.pool ?? []).map((s) => s.id))
  const rowOf = async (s: SiteSummaryRecord, enabled: boolean): Promise<SiteRow> => {
    const runs = await deps.store.runs(s.id)
    return { ...s, enabled, running: running.has(s.id), health: deriveHealth(runs), lastRun: runs[0] ?? null,
      nextRunAt: nextRunAfter(s.id, DEFAULT_SCHEDULE, runs[0]?.at ?? startedAt), itemCount: (await deps.store.items(s.id)).length }
  }
  let off: Set<string> | null = null
  const loadOff = async (): Promise<Set<string>> => {
    if (off) return off
    try { off = new Set(JSON.parse((await deps.settings.read()) ?? '[]') as string[]) } catch { off = new Set() }
    return off
  }
  const runOne = async (siteId: string): Promise<void> => {
    const s = byId.get(siteId)
    if (!s || running.has(siteId)) return
    running.add(siteId)
    try {
      const scraper = await deps.load(siteId)
      const site = { ...s, schedule: DEFAULT_SCHEDULE, latestN: poolIds.has(s.id) ? 50 : 100, killSwitch: false, sources: [] } as unknown as SiteRecord
      const source = { id: siteId, name: s.name, url: s.url } as unknown as SourceRecord
      await runSite({ http: deps.http, store: deps.store, sink: deps.sink, now }, { site, source, config: { id: siteId, method: 'api' }, scraper, suiteId: deps.suiteId })
    } catch (e) {
      await deps.store.addRun(siteId, { at: now(), outcome: 'error', rung: null, items: 0, newItems: 0, durationMs: 0, reason: e instanceof Error ? e.message : String(e) })
    } finally { running.delete(siteId) }
  }
  const queue = createRunQueue(runOne, 4)
  return {
    async list(): Promise<SiteRow[]> {
      const disabled = await loadOff()
      return Promise.all(deps.sites.map((s) => rowOf(s, !disabled.has(s.id))))
    },
    /** The rows of one domain's websites (for the control page); `enabled` is the global scope. */
    async listDomain(domain: number): Promise<SiteRow[]> {
      return Promise.all([...byId.values()].filter((s) => s.domain === domain && s.kind === 'source').map((s) => rowOf(s, deps.scopeOn?.(s.id) ?? false)))
    },
    /** Manual run: goes ahead of scheduled ones; resolves when that site has finished. */
    async runNow(siteId: string): Promise<RunRecord | null> {
      if (!byId.has(siteId)) return null
      queue.enqueue(siteId, 'manual'); await queue.idle()
      return (await deps.store.runs(siteId))[0] ?? null
    },
    /** Read these websites now, ahead of the scheduled ones (only ones the service knows). Returns how many were queued. */
    refresh(ids: readonly string[]): number { const known = ids.filter((id) => byId.has(id)); known.forEach((id) => queue.enqueue(id, 'manual')); return known.length },
    /** Websites that are on and read by the generic reader but would do better with a folder of their own. */
    async candidates(): Promise<Array<{ id: string; name: string; host: string; url: string; domain: number | null } & ReaderNeed>> {
      const out = []
      for (const s of deps.pool ?? []) { if (!deps.scopeOn?.(s.id)) continue; const n = readerNeed(await deps.store.runs(s.id)); if (n) out.push({ id: s.id, name: s.name, host: s.host, url: s.url, domain: s.domain, ...n }) }
      return out
    },
    /** Delete the stored items of websites that are off for everyone. */
    prune: (drop: ReadonlySet<string>): Promise<number> => deps.store.prune(drop),
    runs: (siteId: string): Promise<RunRecord[]> => deps.store.runs(siteId),
    items: (siteId: string): Promise<ScrapeItem[]> => deps.store.items(siteId),
    async setEnabled(siteId: string, on: boolean): Promise<void> {
      const d = await loadOff(); if (on) d.delete(siteId); else d.add(siteId)
      await deps.settings.write(JSON.stringify([...d]))
    },
    /** One scheduler step: queue every enabled site whose planned slot has passed since its last run (a never-run site waits for its next slot). */
    async tick(): Promise<number> {
      const disabled = await loadOff(); let queued = 0; let fresh = 0
      for (const s of deps.sites) {
        if (disabled.has(s.id) || running.has(s.id)) continue
        const last = (await deps.store.runs(s.id))[0]?.at ?? startedAt
        if (nextRunAfter(s.id, DEFAULT_SCHEDULE, last) <= now()) { queue.enqueue(s.id, 'scheduled'); queued++ }
      }
      const mine = (await deps.followed?.()) ?? new Set<string>()
      const ordered = [...(deps.pool ?? [])].sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)))
      for (const s of ordered) {
        if (!deps.scopeOn?.(s.id) || running.has(s.id)) continue
        const runs = await deps.store.runs(s.id)
        const last = runs[0]?.at
        // A site switched on runs soon (a few a minute, so thousands do not start at once); a failing one rests a day after five bad runs in a row.
        if (last === undefined) { if (fresh < BOOT_PER_TICK) { fresh++; queue.enqueue(s.id, 'scheduled'); queued++ } continue }
        // A site that refused (login, check, 403/429) is left alone for a week; one that keeps failing rests a day after five bad runs.
        if (runs[0].outcome === 'blocked' && now() - last < 7 * 86_400_000) continue
        if (runs.length >= 5 && runs.slice(0, 5).every((r) => r.outcome !== 'ok') && now() - last < 86_400_000) continue
        if (nextRunAfter(s.id, DEFAULT_SCHEDULE, last) <= now()) { queue.enqueue(s.id, 'scheduled'); queued++ }
      }
      return queued
    },
    stop: (): void => queue.stop()
  }
}
export type ScraperService = ReturnType<typeof createScraperService>
