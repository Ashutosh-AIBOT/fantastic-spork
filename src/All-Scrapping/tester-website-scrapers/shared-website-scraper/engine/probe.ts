import type { Schedule } from '../schedule/plan'
import type { PoliteHttp, SiteRecord, SiteScraper, SiteSummaryRecord, SourceRecord } from '../types'

export interface ProbeResult { rung: string; health: string; reason?: string; count: number; titles: string[] }

/** A test read: the website is read once and what would be saved is described; nothing is saved and no run is logged. */
export async function probeSite(d: { load(siteId: string): Promise<SiteScraper>; http: PoliteHttp; now: () => number }, s: SiteSummaryRecord, schedule: Schedule): Promise<ProbeResult> {
  const scraper = await d.load(s.id)
  const site = { ...s, schedule, latestN: 50, killSwitch: false, sources: [] } as unknown as SiteRecord
  const o = await scraper.scrape({ site, source: { id: s.id, name: s.name, url: s.url } as unknown as SourceRecord, config: { id: s.id, method: 'api' }, http: d.http, now: d.now, signal: new AbortController().signal })
  return { rung: o.rung, health: o.health, reason: o.reason, count: o.items.length, titles: o.items.slice(0, 5).map((i) => i.title) }
}
