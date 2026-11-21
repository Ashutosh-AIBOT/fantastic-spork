import { rankedItems, type PoliteHttp, type RankedRow, type ScrapeItem } from '../../../../tester-website-scrapers/shared-website-scraper'

const API = 'https://hn.algolia.com/api/v1/search'
const LISTS: ReadonlyArray<{ tag: string; query: string }> = [{ tag: 'Front page', query: 'tags=front_page&hitsPerPage=30' }, { tag: 'Show HN', query: 'tags=show_hn&hitsPerPage=20' }, { tag: 'Ask HN', query: 'tags=ask_hn&hitsPerPage=20' }]
interface Hit { objectID: string; title?: string; url?: string | null; points?: number; num_comments?: number; created_at?: string }

/** What the Hacker News community is reading right now: the front page, Show HN and Ask HN (the questions and problems people bring), in their own order, with points and comments. */
export async function scrape(http: PoliteHttp, siteId = 'news-ycombinator-com', sourceId = 'news-ycombinator-com', now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const rows: RankedRow[] = []; let blocked = ''
  for (const { tag, query } of LISTS) {
    const res = await http.get(`${API}?${query}`, { timeoutMs: 20_000 })
    if (res.status === 403 || res.status === 429) { blocked = `Hacker News search answered ${res.status}.`; continue }
    if (res.status >= 400) continue
    for (const h of (JSON.parse(res.body) as { hits?: Hit[] }).hits ?? []) {
      if (!h.title) continue
      rows.push({ id: h.objectID, title: h.title, url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, at: h.created_at, tag, metric: { label: 'points', value: String(h.points ?? 0) }, snippet: `${h.points ?? 0} points, ${h.num_comments ?? 0} comments. Discussion: https://news.ycombinator.com/item?id=${h.objectID}` })
    }
  }
  const items = rankedItems(rows, { siteId, sourceId, now: now() })
  return blocked && items.length === 0 ? { items, blocked } : items
}
export default scrape
