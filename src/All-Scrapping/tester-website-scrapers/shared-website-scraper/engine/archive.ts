import type { HistoryStore } from '../store/history'
import type { ScraperStore } from '../store/latest'
import type { ScrapeItem } from '../types'
import type { SiteStats, StatsStore } from './stats'

/** One page of what is stored: ask for a day (or all days), a word, a group (tag), and which page. */
export interface PageRequest { sites: readonly string[]; /** One day (YYYY-MM-DD), or omitted for all the days kept (the newest 60). */ day?: string; q?: string; tag?: string; page?: number; pageSize?: number }
export interface PageResult { items: Array<ScrapeItem & { siteId: string }>; total: number; page: number; pages: number; pageSize: number; tags: string[] }
const MAX_DAYS = 60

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
    /**
     * A page of everything stored for these websites, newest first (a ranking keeps its own order within a read). The same call will be answered by a database later: nothing above it changes.
     * `total` and `pages` count everything that matches, so a screen can show "page 2 of 14".
     */
    async page(r: PageRequest): Promise<PageResult> {
      const size = Math.min(200, Math.max(5, Math.round(r.pageSize ?? 25))); const days = r.day ? [r.day] : (await d.history?.days(r.sites) ?? []).slice(0, MAX_DAYS)
      const words = (r.q ?? '').toLowerCase().split(/\s+/).filter(Boolean); const all: Array<ScrapeItem & { siteId: string }> = []
      for (const day of days) for (const [siteId, list] of Object.entries(await (d.history?.day(r.sites, day) ?? Promise.resolve({} as Record<string, ScrapeItem[]>)))) for (const i of list) all.push({ ...i, siteId })
      const tags = [...new Set(all.map((i) => i.tag).filter((t): t is string => Boolean(t)))].sort()
      const hit = all.filter((i) => (!r.tag || i.tag === r.tag) && words.every((w) => `${i.title} ${i.snippet} ${i.siteId}`.toLowerCase().includes(w)))
      hit.sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt) || (a.rank ?? 1e9) - (b.rank ?? 1e9))
      const pages = Math.max(1, Math.ceil(hit.length / size)); const page = Math.min(pages, Math.max(1, Math.round(r.page ?? 1)))
      return { items: hit.slice((page - 1) * size, page * size), total: hit.length, page, pages, pageSize: size, tags }
    },
    /** The days that have anything for these websites, newest first. */
    days: (ids: readonly string[]): Promise<string[]> => d.history?.days(ids) ?? Promise.resolve([])
  }
}
