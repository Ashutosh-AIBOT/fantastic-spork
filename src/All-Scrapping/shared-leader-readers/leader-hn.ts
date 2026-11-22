import { contentHash, type PoliteHttp, type ScrapeItem } from '../tester-website-scrapers/shared-website-scraper'
import { parseLeaderSite } from './leader-facts'
import { dataOf, type LeadersFile } from './leader-data'

interface Hit { objectID: string; title?: string | null; url?: string | null; created_at?: string; points?: number | null; num_comments?: number | null; author?: string }

/** The newest Hacker News stories that name the person (the public Algolia API of Hacker News): what the technology world is discussing about them. Many people are not discussed there: then it is quiet. */
export async function scrape(http: PoliteHttp, siteId: string, sourceId = siteId, now: () => number = Date.now, data?: LeadersFile): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const id = parseLeaderSite(siteId); const p = id && (data ?? dataOf(id.prefix)).people[id.slug]; if (!p) return []
  const res = await http.get(`https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(`"${p.name}"`)}&tags=story&hitsPerPage=15`, { timeoutMs: 20_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `Hacker News search answered ${res.status}.` }
  if (res.status >= 400) return []
  const stamp = new Date(now()).toISOString()
  return ((JSON.parse(res.body) as { hits?: Hit[] }).hits ?? []).filter((h) => h.title).map((h) => ({ title: h.title!, url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, publishedAt: h.created_at ?? null, snippet: `${h.points ?? 0} points and ${h.num_comments ?? 0} comments on Hacker News: https://news.ycombinator.com/item?id=${h.objectID}`.slice(0, 280), sourceId, siteId, hash: contentHash([siteId, h.objectID]), fetchedAt: stamp, author: h.author, metric: { label: 'points', value: String(h.points ?? 0) }, tag: 'Hacker News' }))
}
export default scrape
