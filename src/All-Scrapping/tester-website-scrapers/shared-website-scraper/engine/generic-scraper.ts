import { contentHash } from '../store/hash'
import type { SiteHint } from '../hints'
import type { SiteMemory } from '../state/site-state'
import type { ScrapeContext, ScrapeItem, SiteScraper, SiteSummaryRecord } from '../types'
import { readOne, type Make, type Part } from './read-one'
import { parseFeed } from '../parse/feed'

export { feedLinks, headlineLinks, wall } from './page-parts'
const MAX_URLS = 6
const WEEK = 7 * 86_400_000

/** A feed address learned on an earlier read: one request (a conditional one: a 304 means nothing changed) instead of a search. */
async function viaRecipe(ctx: ScrapeContext, feedUrl: string, etag: string | undefined, lastModified: string | undefined, make: Make): Promise<{ items: ScrapeItem[]; unchanged: boolean; etag?: string; lastModified?: string } | null> {
  const headers: Record<string, string> = {}; if (etag) headers['If-None-Match'] = etag; if (lastModified) headers['If-Modified-Since'] = lastModified
  const r = await ctx.http.get(feedUrl, { timeoutMs: 15_000, signal: ctx.signal, maxBytes: 800_000, headers })
  if (r.status === 304) return { items: [], unchanged: true }
  const items = r.status < 400 && /<(rss|feed|rdf)\b/i.test(r.body.slice(0, 2000)) ? parseFeed(r.body).slice(0, 50).map(make) : []
  return items.length ? { items, unchanged: false, etag: r.etag, lastModified: r.lastModified } : null
}

/**
 * Reads any site with no code of its own, from every link the site has in the sources (a few per run, a different few each day when there are many).
 * With a memory it learns: the feed address that worked (read with If-None-Match / If-Modified-Since next time) and that a site has no feed (not searched for a week).
 * Politeness (robots, rate limit) is in `http`; a refused page is reported as blocked, an empty one as nothing found. A login or human check page is not read.
 */
export function createGenericScraper(site: Pick<SiteSummaryRecord, 'id' | 'url'>, links: readonly string[] = [], memory?: SiteMemory, hint?: SiteHint): SiteScraper {
  const all = [...new Set([site.url, ...links])]
  return {
    id: site.id,
    async scrape(ctx) {
      const stamp = new Date(ctx.now()).toISOString()
      const make: Make = (i) => ({ title: i.title, url: i.url, publishedAt: i.publishedAt, snippet: i.snippet.slice(0, 280), sourceId: site.id, siteId: site.id, hash: contentHash([site.id, i.url]), fetchedAt: stamp, ...(i.author ? { author: i.author } : {}) })
      const st = (await memory?.get()) ?? {}
      const fresh = (st.recipe?.learnedAt ?? 0) > ctx.now() - WEEK
      if (hint?.feedUrls?.length) {
        const seen = new Set<string>(); const merged: ScrapeItem[] = []
        for (const u of hint.feedUrls) { try { const r = await viaRecipe(ctx, u, undefined, undefined, make); for (const i of r?.items ?? []) if (!seen.has(i.hash)) { seen.add(i.hash); merged.push(i) } } catch { /* the other feeds still count */ } }
        if (merged.length) return { items: merged, rung: 'feed', health: 'healthy' }
      }
      const known = hint?.feedUrl ?? (fresh ? st.recipe?.feedUrl : undefined) // a feed address given by hand is always tried first
      if (known) {
        try {
          const r = await viaRecipe(ctx, known, st.recipe?.feedUrl === known ? st.etag : undefined, st.recipe?.feedUrl === known ? st.lastModified : undefined, make)
          if (r?.unchanged) return { items: [], rung: 'feed', health: 'healthy', unchanged: true, reason: 'Not changed since the last read.' }
          if (r) { await memory?.patch({ etag: r.etag, lastModified: r.lastModified, recipe: { feedUrl: known, rung: 'feed', learnedAt: ctx.now() } }); return { items: r.items, rung: 'feed', health: 'healthy' } }
        } catch { /* the learned address failed: search again below */ }
        await memory?.patch({ recipe: undefined, etag: undefined, lastModified: undefined })
      }
      const search = !(st.recipe?.noFeed && fresh)
      const start = all.length > MAX_URLS ? (Math.floor(ctx.now() / 86_400_000) * MAX_URLS) % all.length : 0
      const targets = all.length > MAX_URLS ? Array.from({ length: MAX_URLS }, (_, i) => all[(start + i) % all.length]) : all
      const parts: Part[] = []
      for (const t of targets) { try { parts.push(await readOne(ctx, t, make, search)) } catch (e) { parts.push({ items: [], rung: 'listing', health: 'degraded', reason: e instanceof Error ? e.message : String(e) }) } }
      const seen = new Set<string>()
      const items = parts.flatMap((p) => p.items).filter((i) => !seen.has(i.hash) && seen.add(i.hash))
      const feedPart = parts.find((p) => p.feedUrl && p.items.length)
      const anyFeed = parts.some((p) => p.rung === 'feed' && p.items.length)
      const anyStructured = parts.some((p) => p.rung === 'structured' && p.items.length)
      if (memory && items.length) await memory.patch({ recipe: feedPart ? { feedUrl: feedPart.feedUrl, rung: 'feed', learnedAt: ctx.now() } : { noFeed: true, rung: anyStructured ? 'structured' : 'listing', learnedAt: ctx.now() } })
      if (!items.length && parts.every((p) => p.health === 'blocked')) return { items, rung: 'listing', health: 'blocked', reason: parts[0].reason }
      const note = parts.find((p) => p.reason)?.reason
      const good = anyFeed || anyStructured
      return { items, rung: anyFeed ? 'feed' : anyStructured ? 'structured' : 'listing', health: good ? 'healthy' : 'degraded', ...(good ? {} : { reason: note }) }
    }
  }
}
