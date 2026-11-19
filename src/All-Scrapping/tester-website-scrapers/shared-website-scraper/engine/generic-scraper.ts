import { parseFeed } from '../parse/feed'
import { contentHash } from '../store/hash'
import type { Rung, ScrapeItem, SiteScraper, SiteSummaryRecord } from '../types'

const FEED_PATHS = ['/feed', '/feed.xml', '/rss', '/rss.xml', '/atom.xml', '/index.xml']
const MAX_ITEMS = 50

const decode = (s: string): string => s.replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const plain = (s: string): string => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()

/** The feed addresses a page announces: `<link rel="alternate" type="application/rss+xml" href="...">`. */
export function feedLinks(html: string, base: string): string[] {
  const out: string[] = []
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    if (!/rel=["']?alternate/i.test(tag) || !/type=["']?application\/(rss|atom)\+xml/i.test(tag)) continue
    const href = /href=["']([^"']+)["']/i.exec(tag)?.[1]
    if (!href) continue
    try { out.push(new URL(decode(href), base).toString()) } catch { /* not an address */ }
  }
  return out
}

/** Headline links of a page: links whose text looks like a title (4 to 25 words) and that stay on the same site. Last resort. */
export function headlineLinks(html: string, base: string): Array<{ title: string; url: string }> {
  const host = new URL(base).hostname.replace(/^www\./, '')
  const seen = new Set<string>()
  const out: Array<{ title: string; url: string }> = []
  const region = /<(main|article)\b[\s\S]*<\/\1>/i.exec(html)?.[0] ?? html
  for (const m of region.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = plain(m[2])
    const words = title.split(' ').length
    if (words < 4 || words > 25 || title.length > 200) continue
    let url: string
    try { url = new URL(decode(m[1]), base).toString() } catch { continue }
    if (!/^https?:/.test(url) || new URL(url).hostname.replace(/^www\./, '') !== host || new URL(url).pathname.length < 6) continue
    if (seen.has(url)) continue
    seen.add(url); out.push({ title, url })
    if (out.length >= MAX_ITEMS) break
  }
  return out
}

/** A page that asks for a login or a human check instead of its content. Such a site is not read and nothing is done to get past it. */
export function wall(finalUrl: string, html: string): string | null {
  if (/[/?](log-?in|sign-?in|signin|sso|auth)\b/i.test(new URL(finalUrl).pathname + new URL(finalUrl).search)) return 'The site asks for a login first; it is not read.'
  if (/captcha|cf-challenge|cf-browser-verification|<title>\s*just a moment|are you a human|unusual traffic/i.test(html.slice(0, 20000))) return 'The site shows a human check; it is not read.'
  if (/type=["']?password/i.test(html) && (html.match(/<a\b/gi)?.length ?? 0) < 15) return 'The page is a login form; it is not read.'
  return null
}

/**
 * Reads any site with no code of its own: the feed the page announces, then the usual feed addresses, then the headline links of the page.
 * Politeness (robots, rate limit) is in `http`; a refused page is reported as blocked, an empty one as nothing found. The method that worked is the run's rung.
 */
export function createGenericScraper(site: Pick<SiteSummaryRecord, 'id' | 'url'>): SiteScraper {
  return {
    id: site.id,
    async scrape(ctx) {
      const stamp = new Date(ctx.now()).toISOString()
      const make = (title: string, url: string, publishedAt: string | null, snippet: string): ScrapeItem => ({ title, url, publishedAt, snippet, sourceId: site.id, siteId: site.id, hash: contentHash([site.id, url]), fetchedAt: stamp })
      const home = await ctx.http.get(site.url, { timeoutMs: 15_000, signal: ctx.signal, maxBytes: 600_000 })
      if (home.status === 403 || home.status === 429) return { items: [], rung: 'listing', health: 'blocked', reason: `The site answered ${home.status}.` }
      if (home.status >= 400) return { items: [], rung: 'listing', health: 'degraded', reason: `The site answered ${home.status}.` }
      const closed = wall(home.finalUrl, home.body)
      if (closed) return { items: [], rung: 'listing', health: 'blocked', reason: closed }
      const tried = new Set<string>()
      const candidates = [...feedLinks(home.body, home.finalUrl), ...FEED_PATHS.map((p) => new URL(p, home.finalUrl).toString())]
      for (const url of candidates.slice(0, 4)) {
        if (tried.has(url)) continue
        tried.add(url)
        try {
          const r = await ctx.http.get(url, { timeoutMs: 15_000, signal: ctx.signal, maxBytes: 800_000 })
          if (r.status >= 400 || !/<(rss|feed|rdf)\b/i.test(r.body.slice(0, 2000))) continue
          const items = parseFeed(r.body).slice(0, MAX_ITEMS).map((i) => make(i.title, i.url, i.publishedAt, i.snippet))
          if (items.length) return { items, rung: 'feed' as Rung, health: 'healthy' }
        } catch { /* try the next address */ }
      }
      const items = headlineLinks(home.body, home.finalUrl).map((h) => make(h.title, h.url, null, ''))
      return { items, rung: 'listing', health: 'degraded', reason: items.length ? 'No feed found; read the headline links of the page.' : 'No feed and no headlines found.' }
    }
  }
}
