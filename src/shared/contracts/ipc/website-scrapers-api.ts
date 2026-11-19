import type { ScrapingSite, ScrapingView } from '../collections'
export type ScraperResult<T> = { ok: true; value: T } | { ok: false; error: string }
export type ScraperHealth = 'healthy' | 'degraded' | 'broken' | 'blocked'

export interface ScraperRun {
  at: number; outcome: 'ok' | 'blocked' | 'error' | 'empty'; rung: string | null
  items: number; newItems: number; durationMs: number; reason?: string
}
export interface ScraperSiteRow {
  id: string; name: string; host: string; url: string; kind: 'source' | 'job'
  enabled: boolean; running: boolean; health: { health: ScraperHealth; reason?: string }
  lastRun: ScraperRun | null; nextRunAt: number; itemCount: number
}
export interface ScraperItem { title: string; url: string; publishedAt: string | null; snippet: string; fetchedAt: string; company?: string; location?: string }

/** window.api.websiteScrapers: read-only view of the website scrapers, plus run-now and on/off. */
export interface WebsiteScrapersApi {
  list: () => Promise<ScraperResult<ScraperSiteRow[]>>
  run: (siteId: string) => Promise<ScraperResult<ScraperRun | null>>
  runs: (siteId: string) => Promise<ScraperResult<ScraperRun[]>>
  items: (siteId: string) => Promise<ScraperResult<ScraperItem[]>>
  /** The global on/off of websites (what the app fetches): same groups, domains and websites as a card's Add Power. */
  scopeView: () => Promise<ScraperResult<ScrapingView>>
  scopeSites: (domain: number) => Promise<ScraperResult<ScrapingSite[]>>
  scopeToggle: (key: string, on: boolean) => Promise<ScraperResult<ScrapingView>>
  setEnabled: (siteId: string, enabled: boolean) => Promise<ScraperResult<null>>
}
