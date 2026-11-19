import type { JobItem, Rung, ScrapeItem, SiteScraper } from '../types'

type SiteFn = (http: never, siteId: string, sourceId: string, now: () => number) => Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }>

/** Wrap a site's `scrape` function (it returns items, or `{items, blocked}`) as the engine's SiteScraper. A 403/429 is reported as blocked, never as an empty success. */
export function adaptSite(siteId: string, module: unknown, rung: Rung = 'api'): SiteScraper {
  const fn = (module as { default?: SiteFn }).default
  if (typeof fn !== 'function') throw new Error(`${siteId}: scraper module has no default export`)
  return {
    id: siteId,
    async scrape(ctx) {
      const r = await fn(ctx.http as never, siteId, siteId, ctx.now)
      const items: Array<ScrapeItem | JobItem> = Array.isArray(r) ? r : r.items
      const blocked = Array.isArray(r) ? undefined : r.blocked
      return { items, rung, health: blocked ? 'blocked' : 'healthy', reason: blocked }
    }
  }
}
