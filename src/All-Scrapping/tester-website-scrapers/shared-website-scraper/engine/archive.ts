import type { HistoryStore } from '../store/history'
import type { ScraperStore } from '../store/latest'
import type { ScrapeItem } from '../types'
import type { SiteStats, StatsStore } from './stats'

/** What is kept after the latest lists: the clean-up of websites that are off, and the by-day history the dashboard reads. */
export function createArchive(d: { store: ScraperStore; history?: HistoryStore; stats?: StatsStore; now: () => number }) {
  return {
    /** Delete the stored items of websites that are off for everyone, but only when they were last read more than a week ago (a fresh read is never wiped); the by-day history stays. */
    async prune(drop: ReadonlySet<string>): Promise<number> {
      const old = new Set<string>()
      for (const id of drop) { const last = (await d.store.runs(id))[0]?.at; if (last === undefined || last < d.now() - 7 * 86_400_000) old.add(id) }
      return d.store.prune(old)
    },
    /** The numbers of these websites (total, new a day, health) for a dashboard; a site never read is left out. */
    stats: (ids: readonly string[]): Promise<Record<string, SiteStats>> => d.stats?.many(ids, d.now()) ?? Promise.resolve({}),
    /** What was read on a day by these websites (a website with nothing that day is left out). */
    day: (ids: readonly string[], day: string): Promise<Record<string, ScrapeItem[]>> => d.history?.day(ids, day) ?? Promise.resolve({}),
    /** The days that have anything for these websites, newest first. */
    days: (ids: readonly string[]): Promise<string[]> => d.history?.days(ids) ?? Promise.resolve([])
  }
}
