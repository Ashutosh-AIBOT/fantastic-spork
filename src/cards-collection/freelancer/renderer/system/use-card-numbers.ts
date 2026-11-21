import { useEffect, useMemo, useState } from 'react'
import type { ScraperStats } from '../../../../shared/contracts/ipc'
import type { ScrapingSite } from '../../../../shared/contracts/collections'
import type { ScopeApi } from '../add-power/scope-api'

export interface CardNumbers {
  sites: ScrapingSite[]; stats: Record<string, ScraperStats>
  total: number; newToday: number; new7d: number[]; health: Record<string, number>; lastReadAt: number | null; readSites: number
}
const HEALTHS = ['healthy', 'degraded', 'broken', 'blocked']

/** The numbers of a Domain Scrapper card's websites that are on: stored, new today and by day, health, last read. One cheap call for all of them (the stats files, not the items); read again every 20 seconds and when something was switched. */
export function useCardNumbers(api: ScopeApi, domain: number, version: unknown): CardNumbers | null {
  const [sites, setSites] = useState<ScrapingSite[] | null>(null)
  const [stats, setStats] = useState<Record<string, ScraperStats>>({})
  const [tick, setTick] = useState(0)
  useEffect(() => { const t = setInterval(() => setTick((n) => n + 1), 20_000); return () => clearInterval(t) }, [])
  useEffect(() => { let live = true; void api.sites(domain).then((r) => { if (live && r.ok) setSites(r.value) }); return () => { live = false } }, [api, domain, version])
  const ids = useMemo(() => (sites ?? []).map((s) => s.id), [sites]) // every website of the card: the numbers of the ones that are off are shown too
  useEffect(() => { let live = true; void window.api.websiteScrapers.cardStats(ids).then((r) => { if (live && r.ok) setStats(r.value) }); return () => { live = false } }, [ids, tick])
  return useMemo(() => {
    if (!sites) return null
    const all = sites.filter((s) => s.on).map((s) => stats[s.id]).filter((s): s is ScraperStats => Boolean(s))
    const new7d = [0, 1, 2, 3, 4, 5, 6].map((i) => all.reduce((a, s) => a + (s.new7d[i] ?? 0), 0))
    const health = Object.fromEntries(HEALTHS.map((h) => [h, all.filter((s) => s.health === h).length]))
    return { sites, stats, total: all.reduce((a, s) => a + s.total, 0), newToday: new7d[0], new7d, health, readSites: all.length, lastReadAt: all.reduce<number | null>((m, s) => (s.lastRunAt && (!m || s.lastRunAt > m) ? s.lastRunAt : m), null) }
  }, [sites, stats, ids])
}
