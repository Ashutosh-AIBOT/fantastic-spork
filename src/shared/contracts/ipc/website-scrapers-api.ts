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
export interface ScraperItem {
  title: string; url: string; publishedAt: string | null; snippet: string; fetchedAt: string; company?: string; location?: string
  /** What the website gives with the item: a number ("10000+ searches"), its place in the website's own ranking, a group label ("IN"). */
  metric?: { label: string; value: string }; rank?: number; tag?: string
  experience?: string; skills?: string[]; remote?: boolean; salaryText?: string | null; applyUrl?: string
}

export interface ScraperStats { total: number; new7d: number[]; day: string; lastNewAt: number | null; lastRunAt: number | null; rung: string | null; health: ScraperHealth }
export interface ScraperSiteDetail {
  id: string; name: string; host: string; url: string; domain: number | null; on: boolean; running: boolean
  health: { health: ScraperHealth; reason?: string }; lastRun: ScraperRun | null; nextRunAt: number; itemCount: number
  stats: ScraperStats | null
  /** What the reader has learned: the feed address, whether the site has none, the reading rate and a rest. */
  learned: { feedUrl?: string; noFeed?: boolean; rung?: string; times?: number; restUntil?: number; lastNewAt?: number }
  /** The schedule in force and where it comes from (a rule of the owner's, or the default that adapts). */
  rule: { timesPerDay: number; windowStartHour: number; windowEndHour: number; from: 'default' | 'group' | 'domain' | 'site' }
  adaptive: boolean
  /** The registry status and what is known by hand: what the website really gives, or why it is not read. */
  status?: string; note?: string; reason?: string
}
export interface ScraperPage { items: Array<ScraperItem & { siteId: string }>; total: number; page: number; pages: number; pageSize: number; tags: string[] }
export interface CardSchedule { on: number; total: number; times: number | 'auto' | 'mixed'; nextAt: number | null }
export interface ContactStatus { url: string; ok: boolean; source: 'setting' | 'env' | 'none' }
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
  /** The contact address the scrapers give websites (their User-Agent). Nothing is read until a real one is set. */
  /** One website's control page: row, numbers, what was learned, the schedule. */
  site: (siteId: string) => Promise<ScraperResult<ScraperSiteDetail | null>>
  /** The numbers (total, new by day, health) of many websites at once, for the dashboards; a website never read is left out. */
  cardStats: (ids: string[]) => Promise<ScraperResult<Record<string, ScraperStats>>>
  /** Ask the agent of one website (answers from what is stored; can read now, switch on/off, set times a day). */
  ask: (siteId: string, message: string) => Promise<ScraperResult<string>>
  /** A test read of one website: what it would give, nothing saved and no run logged. */
  probe: (siteId: string) => Promise<ScraperResult<{ rung: string; health: string; reason?: string; count: number; titles: string[] } | null>>
  /** Read these websites now, ahead of the scheduled ones (also when they are not switched on). Returns how many were queued; the reads go on in the background. */
  readNow: (siteIds: string[]) => Promise<ScraperResult<number>>
  /** What these websites found on one day (YYYY-MM-DD, local), by website; and the days that have anything, newest first. */
  /** One page of everything stored for these websites: newest first, filtered by a day (or all days), a word and a group; `total` and `pages` count everything that matches. */
  page: (req: { siteIds: string[]; day?: string; q?: string; tag?: string; page?: number; pageSize?: number }) => Promise<ScraperResult<ScraperPage>>
  day: (siteIds: string[], day: string) => Promise<ScraperResult<Record<string, ScraperItem[]>>>
  days: (siteIds: string[]) => Promise<ScraperResult<string[]>>
  /** The reading schedule of a card's websites (how many are on, once / twice / three times a day, automatic or mixed) and when the next read is due; and setting it (0 = off, 'auto' = each website at its own pace). */
  cardSchedule: (siteIds: string[]) => Promise<ScraperResult<CardSchedule>>
  setCardSchedule: (siteIds: string[], times: 0 | 1 | 2 | 3 | 'auto') => Promise<ScraperResult<CardSchedule>>
  contact: () => Promise<ScraperResult<ContactStatus>>
  setContact: (url: string) => Promise<ScraperResult<ContactStatus>>
}
