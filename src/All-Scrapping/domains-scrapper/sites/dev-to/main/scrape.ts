import { rankedItems, type PoliteHttp, type RankedRow, type ScrapeItem } from '../../../../tester-website-scrapers/shared-website-scraper'

const API = 'https://dev.to/api/articles?top=7&per_page=25'
interface Article { id: number; title?: string; url?: string; public_reactions_count?: number; comments_count?: number; published_at?: string; tag_list?: string[] }

/** The developer articles people reacted to most this week, in their own order, with reactions and comments. */
export async function scrape(http: PoliteHttp, siteId = 'dev-to', sourceId = 'dev-to', now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const res = await http.get(API, { timeoutMs: 20_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `DEV answered ${res.status}.` }
  if (res.status >= 400) return []
  const rows: RankedRow[] = (JSON.parse(res.body) as Article[]).filter((a) => a.title && a.url).map((a) => ({ id: String(a.id), title: a.title!, url: a.url!, at: a.published_at, tag: 'Top this week', metric: { label: 'reactions', value: String(a.public_reactions_count ?? 0) }, snippet: `${a.comments_count ?? 0} comments. ${(a.tag_list ?? []).map((t) => `#${t}`).join(' ')}` }))
  return rankedItems(rows, { siteId, sourceId, now: now() })
}
export default scrape
