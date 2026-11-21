import type { ScrapeItem } from '../types'
import type { StoreIO } from './latest'

const safe = (k: string): string => k.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '_')
/** The local calendar day (YYYY-MM-DD) of a moment: the day a person would say it was read. */
export const dayOf = (t: number): string => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const RETENTION_DAYS = 120

/**
 * Everything every read found, kept by day, so the dashboard can show any day and nothing is lost when a website's latest list moves on:
 * `history/<website>/<YYYY-MM-DD>.json` holds that day's items (each with the time it was read), newest read last. Small files; days older than the retention are removed.
 */
export function createHistoryStore(io: StoreIO) {
  const key = (site: string, day: string): string => `history/${safe(site)}/${day}.json`
  const load = async (site: string, day: string): Promise<ScrapeItem[]> => { try { return JSON.parse((await io.read(key(site, day))) ?? '[]') as ScrapeItem[] } catch { return [] } }
  return {
    /** Add what a read found to the day it was read (an item already there is kept as it was). */
    async add(site: string, items: readonly ScrapeItem[]): Promise<void> {
      const byDay = new Map<string, ScrapeItem[]>()
      for (const i of items) { const t = Date.parse(i.fetchedAt); const d = dayOf(Number.isNaN(t) ? Date.now() : t); byDay.set(d, [...(byDay.get(d) ?? []), i]) }
      for (const [day, list] of byDay) {
        const have = await load(site, day); const seen = new Set(have.map((i) => i.hash))
        const fresh = list.filter((i) => !seen.has(i.hash)); if (fresh.length) await io.write(key(site, day), JSON.stringify([...have, ...fresh]))
      }
    },
    /** What was read on a day, of these websites (a website with nothing that day is left out). */
    async day(sites: readonly string[], day: string): Promise<Record<string, ScrapeItem[]>> {
      const out: Record<string, ScrapeItem[]> = {}
      for (let i = 0; i < sites.length; i += 40) await Promise.all(sites.slice(i, i + 40).map(async (s) => { const l = await load(s, day); if (l.length) out[s] = l }))
      return out
    },
    /** The days that have anything for these websites, newest first. */
    async days(sites: readonly string[]): Promise<string[]> {
      if (!io.list) return []
      const all = new Set<string>()
      for (let i = 0; i < sites.length; i += 40) await Promise.all(sites.slice(i, i + 40).map(async (s) => { for (const k of await io.list!(`history/${safe(s)}/`)) { const m = /(\d{4}-\d{2}-\d{2})\.json$/.exec(k); if (m) all.add(m[1]) } }))
      return [...all].sort().reverse()
    },
    /** Remove the days older than the retention (120 days). Returns how many files went. */
    async prune(now: number, sites: readonly string[]): Promise<number> {
      if (!io.list || !io.remove) return 0
      const oldest = dayOf(now - RETENTION_DAYS * 86_400_000); let n = 0
      for (const s of sites) for (const k of await io.list(`history/${safe(s)}/`)) { const m = /(\d{4}-\d{2}-\d{2})\.json$/.exec(k); if (m && m[1] < oldest) { await io.remove(k); n++ } }
      return n
    }
  }
}
export type HistoryStore = ReturnType<typeof createHistoryStore>
