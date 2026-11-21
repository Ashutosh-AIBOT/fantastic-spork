import { parseJsonLd } from '../parse/jsonld'
import { parseFeed, type RawItem } from '../parse/feed'
import { parseNewsSitemap, sitemapChildren } from '../parse/sitemap'
import type { Rung, ScrapeContext, ScrapeItem } from '../types'
import { feedLinks, headlineLinks, wall } from './page-parts'

export const FEED_PATHS = ['/feed', '/feed.xml', '/rss', '/rss.xml', '/atom.xml', '/index.xml']
const NEWS_MAPS = ['/news-sitemap.xml', '/sitemap-news.xml', '/sitemap_news.xml', '/sitemap.xml']
const MAX_ITEMS = 50
export type Part = { items: ScrapeItem[]; rung: Rung; health: 'healthy' | 'degraded' | 'blocked'; reason?: string; feedUrl?: string }
export type Make = (item: RawItem) => ScrapeItem

const asFeed = (body: string, make: Make): ScrapeItem[] => (/<(rss|feed|rdf)\b/i.test(body.slice(0, 2000)) ? parseFeed(body).slice(0, MAX_ITEMS).map(make) : [])

/** The places a site may keep a news sitemap (its own `/sitemap.xml` may be an index of sitemaps; the news-like children are read). */
async function readSitemaps(ctx: ScrapeContext, base: string, make: Make): Promise<ScrapeItem[]> {
  const get = (url: string) => ctx.http.get(url, { timeoutMs: 15_000, signal: ctx.signal, maxBytes: 1_500_000 })
  for (const path of NEWS_MAPS) {
    try {
      const r = await get(new URL(path, base).toString())
      if (r.status >= 400 || !r.body) continue
      const direct = parseNewsSitemap(r.body)
      if (direct.length) return direct.slice(0, MAX_ITEMS).map(make)
      for (const child of sitemapChildren(r.body).filter((c) => /news|latest|recent|post|article/i.test(c)).slice(0, 2)) {
        const c = await get(child); const items = c.status < 400 ? parseNewsSitemap(c.body) : []
        if (items.length) return items.slice(0, MAX_ITEMS).map(make)
      }
    } catch { /* the next place */ }
  }
  return []
}

/**
 * Read one address: it is a feed itself, or announces one, or the usual feed addresses have one, or its structured data (JSON-LD) lists articles,
 * or a news sitemap does, and its headline links are the last resort. `search: false` skips the guessing of feed addresses and sitemaps (a site known to have none).
 */
export async function readOne(ctx: ScrapeContext, target: string, make: Make, search = true): Promise<Part> {
  const get = (url: string, maxBytes: number, truncate = false) => ctx.http.get(url, { timeoutMs: 15_000, signal: ctx.signal, maxBytes, truncate })
  const page = await get(target, 800_000, true) // a long page is read as far as the limit
  if (page.status === 403 || page.status === 429) return { items: [], rung: 'listing', health: 'blocked', reason: `The site answered ${page.status}.` }
  if (page.status >= 400) return { items: [], rung: 'listing', health: 'degraded', reason: `The site answered ${page.status}.` }
  const own = asFeed(page.body, make)
  if (own.length) return { items: own, rung: 'feed', health: 'healthy', feedUrl: page.finalUrl }
  const closed = wall(page.finalUrl, page.body)
  if (closed) return { items: [], rung: 'listing', health: 'blocked', reason: closed }
  const announced = feedLinks(page.body, page.finalUrl)
  for (const url of [...new Set([...announced, ...(search ? FEED_PATHS.map((p) => new URL(p, page.finalUrl).toString()) : [])])].slice(0, 4)) {
    try {
      const r = await get(url, 800_000)
      const items = r.status < 400 ? asFeed(r.body, make) : []
      if (items.length) return { items, rung: 'feed', health: 'healthy', feedUrl: url }
    } catch { /* try the next address */ }
  }
  const structured = parseJsonLd(page.body, page.finalUrl)
  if (structured.length) return { items: structured.slice(0, MAX_ITEMS).map(make), rung: 'structured', health: 'healthy' }
  if (search) { const maps = await readSitemaps(ctx, page.finalUrl, make); if (maps.length) return { items: maps, rung: 'structured', health: 'healthy' } }
  const items = headlineLinks(page.body, page.finalUrl).map((h) => make({ title: h.title, url: h.url, publishedAt: null, snippet: '' }))
  return { items, rung: 'listing', health: 'degraded', reason: items.length ? 'No feed found; read the headline links of the page.' : 'No feed and no headlines found.' }
}
