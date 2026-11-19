import type { TraceDeps } from '../../../../shared/trace'
import { deriveHealth, type HealthResult, type RunRecord } from '../health'
import { nextRunAfter, type Schedule } from '../schedule/plan'
import type { ScraperStore } from '../store/latest'
import type { PoliteHttp, ScrapeItem, SiteRecord, SiteScraper, SiteSummaryRecord, SourceRecord } from '../types'
import { createRunQueue } from './queue'
import { runSite } from './run-site'

export const DEFAULT_SCHEDULE: Schedule = { timesPerDay: 3, windowStartHour: 6, windowEndHour: 22 }
export interface SiteRow extends SiteSummaryRecord {
  enabled: boolean; running: boolean; health: HealthResult; lastRun: RunRecord | null; nextRunAt: number; itemCount: number
}
export interface ServiceDeps {
  http: PoliteHttp; store: ScraperStore; sink: TraceDeps['sink']; suiteId: string; now?: () => number
  sites: readonly SiteSummaryRecord[]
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
  const byId = new Map(deps.sites.map((s) => [s.id, s]))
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
      const site = { ...s, schedule: DEFAULT_SCHEDULE, latestN: 100, killSwitch: false, sources: [] } as unknown as SiteRecord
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
      return Promise.all(deps.sites.map(async (s): Promise<SiteRow> => {
        const runs = await deps.store.runs(s.id)
        return { ...s, enabled: !disabled.has(s.id), running: running.has(s.id), health: deriveHealth(runs), lastRun: runs[0] ?? null,
          nextRunAt: nextRunAfter(s.id, DEFAULT_SCHEDULE, runs[0]?.at ?? startedAt), itemCount: (await deps.store.items(s.id)).length }
      }))
    },
    /** Manual run: goes ahead of scheduled ones; resolves when that site has finished. */
    async runNow(siteId: string): Promise<RunRecord | null> {
      if (!byId.has(siteId)) return null
      queue.enqueue(siteId, 'manual'); await queue.idle()
      return (await deps.store.runs(siteId))[0] ?? null
    },
    runs: (siteId: string): Promise<RunRecord[]> => deps.store.runs(siteId),
    items: (siteId: string): Promise<ScrapeItem[]> => deps.store.items(siteId),
    async setEnabled(siteId: string, on: boolean): Promise<void> {
      const d = await loadOff(); if (on) d.delete(siteId); else d.add(siteId)
      await deps.settings.write(JSON.stringify([...d]))
    },
    /** One scheduler step: queue every enabled site whose planned slot has passed since its last run (a never-run site waits for its next slot). */
    async tick(): Promise<number> {
      const disabled = await loadOff(); let queued = 0
      for (const s of deps.sites) {
        if (disabled.has(s.id) || running.has(s.id)) continue
        const last = (await deps.store.runs(s.id))[0]?.at ?? startedAt
        if (nextRunAfter(s.id, DEFAULT_SCHEDULE, last) <= now()) { queue.enqueue(s.id, 'scheduled'); queued++ }
      }
      return queued
    },
    stop: (): void => queue.stop()
  }
}
export type ScraperService = ReturnType<typeof createScraperService>
