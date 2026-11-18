import type { ScrapeItem } from '../types'
import type { RunRecord } from '../health'

/** Where the engine keeps its small JSON files. The app supplies atomic writes under userData; tests supply a map. */
export interface StoreIO { read(key: string): Promise<string | null>; write(key: string, text: string): Promise<void> }

const MAX_RUNS = 50
const safe = (k: string): string => k.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '_')
const when = (i: ScrapeItem): string => i.publishedAt ?? i.fetchedAt

/** Latest items per source (newest first, capped) and the last 50 runs per site. Metadata and short snippets only, never full pages. */
export function createLatestStore(io: StoreIO) {
  const load = async <T>(key: string, empty: T): Promise<T> => {
    const text = await io.read(key)
    if (!text) return empty
    try { return JSON.parse(text) as T } catch { return empty }
  }
  return {
    async items(sourceKey: string): Promise<ScrapeItem[]> { return load(`items/${safe(sourceKey)}.json`, [] as ScrapeItem[]) },
    /** Add new items (known ones keep their first-seen time), newest first, keep only `latestN`. Returns how many were new. */
    async putItems(sourceKey: string, fresh: ScrapeItem[], latestN: number): Promise<number> {
      const key = `items/${safe(sourceKey)}.json`
      const old = await load(key, [] as ScrapeItem[])
      const known = new Map(old.map((i) => [i.hash, i]))
      let added = 0
      for (const i of fresh) { if (!known.has(i.hash)) added++; known.set(i.hash, known.get(i.hash) ?? i) }
      const merged = [...known.values()].sort((a, b) => when(b).localeCompare(when(a))).slice(0, Math.max(1, latestN))
      await io.write(key, JSON.stringify(merged))
      return added
    },
    async runs(siteId: string): Promise<RunRecord[]> { return load(`runs/${safe(siteId)}.json`, [] as RunRecord[]) },
    async addRun(siteId: string, run: RunRecord): Promise<void> {
      const key = `runs/${safe(siteId)}.json`
      await io.write(key, JSON.stringify([run, ...(await load(key, [] as RunRecord[]))].slice(0, MAX_RUNS)))
    }
  }
}
export type ScraperStore = ReturnType<typeof createLatestStore>
