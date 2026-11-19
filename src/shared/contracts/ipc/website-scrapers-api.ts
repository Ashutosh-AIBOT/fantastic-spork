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

export interface ReaderCandidate { id: string; name: string; host: string; url: string; domain: number | null; need: 'no-feed' | 'broken'; why: string }

/** window.api.websiteScrapers: read-only view of the website scrapers, plus run-now and on/off. */
export interface WebsiteScrapersApi {
  list: () => Promise<ScraperResult<ScraperSiteRow[]>>
  run: (siteId: string) => Promise<ScraperResult<ScraperRun | null>>
  runs: (siteId: string) => Promise<ScraperResult<ScraperRun[]>>
  items: (siteId: string) => Promise<ScraperResult<ScraperItem[]>>
  /** The global on/off of websites (what the app fetches): same groups, domains and websites as a card's Add Power. */
  scopeView: () => Promise<ScraperResult<ScrapingView>>
  scopeSites: (domain: number) => Promise<ScraperResult<ScrapingSite[]>>
  /** Pause or resume all reading, without changing what is switched on. */
  /** Set (or with null remove) the schedule rule of a group (`g:03`), a domain (`d:031`) or a website (`s:<id>`). */
  setRule: (key: string, rule: { timesPerDay: number; windowStartHour: number; windowEndHour: number } | null) => Promise<ScraperResult<ScrapingView>>
  /** The next reads of the whole schedule machine, soonest first. */
  upcoming: (limit?: number) => Promise<ScraperResult<Array<{ id: string; name: string; at: number }>>>
  /** Switch many websites on or off for reading at once (the websites of a system card). */
  toggleMany: (ids: string[], on: boolean) => Promise<ScraperResult<ScrapingView>>
  /** How many of these websites are switched on for reading. */
  scopeStatus: (ids: string[]) => Promise<ScraperResult<{ on: number; total: number }>>
  pauseAll: (paused: boolean) => Promise<ScraperResult<ScrapingView>>
  scopeToggle: (key: string, on: boolean) => Promise<ScraperResult<ScrapingView>>
  /** Websites that are on but would do better with a reader of their own. */
  candidates: () => Promise<ScraperResult<ReaderCandidate[]>>
  setEnabled: (siteId: string, enabled: boolean) => Promise<ScraperResult<null>>
}
