import data from './hints.json'

/** What is known by hand about a website, found by looking at it once: where its feed is, how often it is worth reading, why it is not read, and what it really gives. Small and short on purpose: the reader learns the rest by itself. */
export interface SiteHint {
  /** A feed address that works, so the first read is one request. */
  feedUrl?: string
  /** Several feeds of one website (for example a publisher's news and its journals): all are read and merged. */
  feedUrls?: string[]
  /** A rate better than the adaptive one (a feed that changes by the hour), until the owner sets a rule. */
  schedule?: { timesPerDay: number; windowStartHour: number; windowEndHour: number }
  /** How many items to keep (default 50). */
  latestN?: number
  /** One honest line about what the website gives. */
  note?: string
  /** Why the website is not read (blocked, tool only). */
  reason?: string
}
const sites = (data as { sites: Record<string, SiteHint> }).sites
export const hintOf = (siteId: string): SiteHint | undefined => sites[siteId]
