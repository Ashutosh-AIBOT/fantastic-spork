import { contentHash } from '../store/hash'
import type { ScrapeItem } from '../types'

/** One line of a ranking a website publishes (a front page, a top list, a chart): who it is, where it leads to, its number and the list (group) it belongs to. */
export interface RankedRow { id: string; title: string; url: string; at?: string | null; snippet?: string; metric?: { label: string; value: string }; tag: string }

/** Turns the lines of one or more rankings into items: the place in its list (`rank`) is the position within the same `tag`, and the key has the day, so the same entry on another day is a new item and on the same day the same one. */
export function rankedItems(rows: readonly RankedRow[], c: { siteId: string; sourceId: string; now: number }): ScrapeItem[] {
  const stamp = new Date(c.now).toISOString(); const day = stamp.slice(0, 10); const place = new Map<string, number>()
  return rows.map((r): ScrapeItem => {
    const rank = (place.get(r.tag) ?? 0) + 1; place.set(r.tag, rank)
    return { title: r.title.replace(/\s+/g, ' ').trim(), url: r.url, publishedAt: r.at ?? null, snippet: (r.snippet ?? '').replace(/\s+/g, ' ').trim().slice(0, 280), sourceId: c.sourceId, siteId: c.siteId, hash: contentHash([c.siteId, r.tag, day, r.id]), fetchedAt: stamp, rank, tag: r.tag, ...(r.metric ? { metric: r.metric } : {}) }
  }).filter((i) => i.title && i.url)
}
