import { contentHash, type PoliteHttp, type ScrapeItem } from '../../tester-website-scrapers/shared-website-scraper'
import { iso } from './text'

/** New products shown by their makers on Hacker News ("Show HN"), newest first: small teams that just launched and may need help. */
export async function readShow(http: PoliteHttp, siteId: string, sourceId: string, now: () => number): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const res = await http.get('https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&hitsPerPage=40', { timeoutMs: 20_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `Hacker News search answered ${res.status}.` }
  if (res.status >= 400) return []
  const stamp = new Date(now()).toISOString()
  return ((JSON.parse(res.body) as { hits?: Array<{ objectID: string; title?: string; url?: string | null; created_at?: string; points?: number; author?: string; num_comments?: number }> }).hits ?? []).filter((h) => h.title).map((h) => ({ title: h.title!, url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, publishedAt: iso(h.created_at), snippet: `${h.points ?? 0} points · ${h.num_comments ?? 0} comments · https://news.ycombinator.com/item?id=${h.objectID}`, sourceId, siteId, hash: contentHash([siteId, h.objectID]), fetchedAt: stamp, author: h.author, tag: 'Show HN', metric: { label: 'points', value: String(h.points ?? 0) } }))
}
