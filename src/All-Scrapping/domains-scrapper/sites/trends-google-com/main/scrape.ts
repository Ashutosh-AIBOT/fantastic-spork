import { contentHash, type PoliteHttp, type ScrapeItem } from '../../../../tester-website-scrapers/shared-website-scraper'
import { parseTrends } from './parse-trends'

/** The countries read from Google's public "Trending now" feed. */
const GEOS: ReadonlyArray<{ geo: string; label: string }> = [{ geo: 'US', label: 'the US' }, { geo: 'IN', label: 'India' }]
const feed = (geo: string): string => `https://trends.google.com/trending/rss?geo=${geo}`

/**
 * What people are searching for right now, in the US and in India: one item for each search term, with how many searches it has and its first related news story.
 * The feed gives every item the same link, so the item's link is the news story (or a Google search for the term) and its key is the country, the day and the term.
 */
export async function scrape(http: PoliteHttp, siteId = 'trends-google-com', sourceId = 'trends-google-com', now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const items: ScrapeItem[] = []; const stamp = new Date(now()).toISOString(); const day = stamp.slice(0, 10); let blocked = ''
  for (const { geo, label } of GEOS) {
    const res = await http.get(feed(geo), { timeoutMs: 20_000 })
    if (res.status === 403 || res.status === 429) { blocked = `Google Trends answered ${res.status}.`; continue }
    if (res.status >= 400) continue
    parseTrends(res.body).forEach((r, i) => items.push({
      title: r.term, url: r.newsUrl || `https://www.google.com/search?q=${encodeURIComponent(r.term)}`, publishedAt: r.at,
      snippet: `Searched in ${label}${r.traffic ? `: ${r.traffic} searches` : ''}${r.newsTitle ? `. ${r.newsTitle}${r.newsSource ? ` (${r.newsSource})` : ''}` : ''}`.slice(0, 280),
      sourceId, siteId, hash: contentHash([siteId, geo, day, r.term]), fetchedAt: stamp,
      ...(r.traffic ? { metric: { label: 'searches', value: r.traffic } } : {}), rank: i + 1, tag: geo
    }))
  }
  return blocked && items.length === 0 ? { items, blocked } : items
}
export default scrape
