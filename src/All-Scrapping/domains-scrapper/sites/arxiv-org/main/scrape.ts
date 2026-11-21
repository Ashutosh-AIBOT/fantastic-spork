import { contentHash, parseFeed, type PoliteHttp, type RawItem } from '../../../../tester-website-scrapers/shared-website-scraper'

export interface ScrapedItem extends RawItem {
  sourceId: string; siteId: string; hash: string; fetchedAt: string
}

// export.arxiv.org/api is disallowed for all robots (Disallow: /); the official RSS feeds are the allowed route.
// arXiv announces nothing on Saturday and Sunday: its feeds are then valid but empty, and the items of the last announcement stay stored.
const CATEGORIES = ['cs.AI', 'cs.LG', 'cs.CL', 'cs.CV', 'stat.ML', 'astro-ph', 'physics', 'math', 'q-bio', 'q-fin', 'econ', 'eess']
const feed = (cat: string): string => `https://rss.arxiv.org/rss/${cat}`

/** The newest papers of the main arXiv categories (up to 15 of each), one polite request each.
 * Fetching, robots, rate limits, hashing and feed parsing come from the shared kit. */
export async function scrape(
  http: PoliteHttp,
  siteId = 'arxiv-org',
  sourceId = 'arxiv-org-31-1',
  now: () => number = Date.now
): Promise<ScrapedItem[]> {
  const out = new Map<string, ScrapedItem>()
  for (const cat of CATEGORIES) {
    const res = await http.get(feed(cat), { timeoutMs: 20000 })
    if (res.status === 403 || res.status === 429) break
    if (res.status >= 400) continue
    for (const item of parseFeed(res.body).slice(0, 15)) if (!out.has(item.url)) out.set(item.url, { ...item, tag: cat, sourceId, siteId, hash: contentHash([siteId, item.url]), fetchedAt: new Date(now()).toISOString() } as ScrapedItem)
  }
  return [...out.values()]
}

export default scrape
