export type SiteKind = 'source' | 'job'
/** `blocked`: the site refuses automated reading (robots, 403) and is never read. `tool`: a tool with no public data (an account is needed) and is not read either. */
export type SiteStatus = 'pending' | 'custom' | 'done' | 'blocked' | 'tool'
export type Health = 'healthy' | 'degraded' | 'broken' | 'blocked'
export type Rung = 'api' | 'feed' | 'structured' | 'listing' | 'selectors' | 'browser'
export interface ScrapeItem {
  title: string; url: string; publishedAt: string | null; snippet: string
  sourceId: string; siteId: string; hash: string; fetchedAt: string
  /** Key facts some pages give besides the title: who wrote it and in which language. */
  author?: string; lang?: string
  /** A number the website gives with the item ("10000+ searches", "3.9M views"), its place in the website's own ranking, and a short group label (a country like "IN"). */
  metric?: { label: string; value: string }; rank?: number; tag?: string
}
export interface JobItem extends ScrapeItem {
  company: string; location: string; remote: boolean
  salaryText: string | null; postedAt: string | null; applyUrl: string
  /** Optional details some portals give: experience wanted, skills, kind of job and the portal's own job id. */
  experience?: string; skills?: string[]; employmentType?: string; portalJobId?: string
  /** The portal's own words for how old the job is ("Just now", "1 day ago"). */
  postedText?: string
}
export interface SourceRecord {
  id: string; name: string; url: string; use: string; section: string
  sectionKind: string; sourceType: string | null; india: boolean
  methodHint: Rung | 'blocked'; rung: Rung | null; lastRunAt: string | null; error: string | null
}
/** The only site fields bundled into the app. */
export interface SiteSummaryRecord {
  id: string; name: string; host: string; url: string; kind: SiteKind
  domain: number | null; status: SiteStatus
}
export interface SiteRecord extends SiteSummaryRecord {
  domainName: string | null; country: 'global' | 'IN'
  status: SiteStatus; statusReason: string | null; adapter: string | null
  schedule: { timesPerDay: number; windowStartHour: number; windowEndHour: number }
  latestN: number; killSwitch: boolean
  robots: 'allowed' | 'disallowed' | 'unknown'; tos: 'allowed' | 'unknown' | 'prohibited'
  notes: string; sources: SourceRecord[]
}
export interface Registry {
  version: number; generatedFrom: string; generatedAt: string
  stats: { domainFiles: number; sourceRows: number; uniqueUrls: number; hosts: number }
  sites: SiteSummaryRecord[]
}
/** Loaded only in the main process, on demand; never imported by renderer code. */
export interface SourcesFile {
  version: number; generatedAt: string; sites: Record<string, SourceRecord[]>
}
export interface SiteConfig {
  id: string; method: Rung; rateLimitMs?: number; timeoutMs?: number; latestN?: number
  api?: { base: string; params: Record<string, string> }
  selectors?: { item: string; title: string; url: string; date?: string; snippet?: string }
  quirks?: string[]; robots?: string; tos?: string; needsAccount?: boolean
}
export interface PoliteHttp {
  /** `headers` are extra request headers (the conditional ones: If-None-Match, If-Modified-Since). A 304 answer has status 304 and an empty body. */
  get(url: string, opts?: { timeoutMs?: number; signal?: AbortSignal; maxBytes?: number; headers?: Record<string, string>; /** Read a page only as far as `maxBytes` instead of failing when it is longer (not for feeds or API answers). */ truncate?: boolean }): Promise<{
    status: number; body: string; finalUrl: string; contentType: string; etag?: string; lastModified?: string
  }>
}
export interface ScrapeContext {
  site: SiteRecord; source: SourceRecord; config: SiteConfig
  http: PoliteHttp; now: () => number; signal: AbortSignal
}
/** `unchanged`: the site said nothing changed since the last read (a cheap, good run with no items). */
export interface ScrapeOutcome { items: ScrapeItem[]; rung: Rung; health: Health; reason?: string; unchanged?: boolean }
export interface SiteScraper { id: string; scrape(ctx: ScrapeContext): Promise<ScrapeOutcome> }
export interface RobotsDecision { allowed: boolean; rule?: string; degraded?: boolean }
