import { parseFeed } from '../parse/feed'
import { contentHash } from '../store/hash'
import type { Rung, ScrapeContext, ScrapeItem, SiteScraper, SiteSummaryRecord } from '../types'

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

const MAX_URLS = 6
type Part = { items: ScrapeItem[]; rung: Rung; health: 'healthy' | 'degraded' | 'blocked'; reason?: string }
type Make = (title: string, url: string, publishedAt: string | null, snippet: string) => ScrapeItem

/** Read one address: it is a feed itself, or announces one, or the usual feed addresses have one, or its headline links are the last resort. */
async function readOne(ctx: ScrapeContext, target: string, make: Make): Promise<Part> {
  const get = (url: string, maxBytes: number) => ctx.http.get(url, { timeoutMs: 15_000, signal: ctx.signal, maxBytes })
  const page = await get(target, 800_000)
  if (page.status === 403 || page.status === 429) return { items: [], rung: 'listing', health: 'blocked', reason: `The site answered ${page.status}.` }
  if (page.status >= 400) return { items: [], rung: 'listing', health: 'degraded', reason: `The site answered ${page.status}.` }
  const asFeed = (body: string): ScrapeItem[] => (/<(rss|feed|rdf)\b/i.test(body.slice(0, 2000)) ? parseFeed(body).slice(0, MAX_ITEMS).map((i) => make(i.title, i.url, i.publishedAt, i.snippet)) : [])
  const own = asFeed(page.body)
  if (own.length) return { items: own, rung: 'feed', health: 'healthy' }
  const closed = wall(page.finalUrl, page.body)
  if (closed) return { items: [], rung: 'listing', health: 'blocked', reason: closed }
  for (const url of [...new Set([...feedLinks(page.body, page.finalUrl), ...FEED_PATHS.map((p) => new URL(p, page.finalUrl).toString())])].slice(0, 4)) {
    try {
      const r = await get(url, 800_000)
      const items = r.status < 400 ? asFeed(r.body) : []
      if (items.length) return { items, rung: 'feed', health: 'healthy' }
    } catch { /* try the next address */ }
  }
  const items = headlineLinks(page.body, page.finalUrl).map((h) => make(h.title, h.url, null, ''))
  return { items, rung: 'listing', health: 'degraded', reason: items.length ? 'No feed found; read the headline links of the page.' : 'No feed and no headlines found.' }
}

/**
 * Reads any site with no code of its own, from every link the site has in the sources (a few per run, a different few each day when there are many).
 * Politeness (robots, rate limit) is in `http`; a refused page is reported as blocked, an empty one as nothing found. A login or human check page is not read.
 */
export function createGenericScraper(site: Pick<SiteSummaryRecord, 'id' | 'url'>, links: readonly string[] = []): SiteScraper {
  const all = [...new Set([site.url, ...links])]
  return {
    id: site.id,
    async scrape(ctx) {
      const stamp = new Date(ctx.now()).toISOString()
      const make: Make = (title, url, publishedAt, snippet) => ({ title, url, publishedAt, snippet, sourceId: site.id, siteId: site.id, hash: contentHash([site.id, url]), fetchedAt: stamp })
      const start = all.length > MAX_URLS ? (Math.floor(ctx.now() / 86_400_000) * MAX_URLS) % all.length : 0
      const targets = all.length > MAX_URLS ? Array.from({ length: MAX_URLS }, (_, i) => all[(start + i) % all.length]) : all
      const parts: Part[] = []
      for (const t of targets) { try { parts.push(await readOne(ctx, t, make)) } catch (e) { parts.push({ items: [], rung: 'listing', health: 'degraded', reason: e instanceof Error ? e.message : String(e) }) } }
      const seen = new Set<string>()
      const items = parts.flatMap((p) => p.items).filter((i) => !seen.has(i.hash) && seen.add(i.hash))
      const anyFeed = parts.some((p) => p.rung === 'feed' && p.items.length)
      if (!items.length && parts.every((p) => p.health === 'blocked')) return { items, rung: 'listing', health: 'blocked', reason: parts[0].reason }
      const note = parts.find((p) => p.reason)?.reason
      return { items, rung: anyFeed ? 'feed' : 'listing', health: anyFeed ? 'healthy' : 'degraded', ...(anyFeed ? {} : { reason: note }) }
    }
  }
}
