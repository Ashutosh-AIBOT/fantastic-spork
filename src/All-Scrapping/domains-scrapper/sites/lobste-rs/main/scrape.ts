import { rankedItems, type PoliteHttp, type RankedRow, type ScrapeItem } from '../../../../tester-website-scrapers/shared-website-scraper'

const API = 'https://lobste.rs/hottest.json'
interface Story { short_id: string; title?: string; url?: string; score?: number; comment_count?: number; created_at?: string; comments_url?: string; tags?: string[] }

/** The stories the Lobsters community pushes up right now, in their own order, with score and comments (a story without an address links to its discussion). */
export async function scrape(http: PoliteHttp, siteId = 'lobste-rs', sourceId = 'lobste-rs', now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const res = await http.get(API, { timeoutMs: 20_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `Lobsters answered ${res.status}.` }
  if (res.status >= 400) return []
  const rows: RankedRow[] = (JSON.parse(res.body) as Story[]).filter((s) => s.title).map((s) => ({ id: s.short_id, title: s.title!, url: s.url || s.comments_url || `https://lobste.rs/s/${s.short_id}`, at: s.created_at ? new Date(s.created_at).toISOString() : null, tag: 'Hottest', metric: { label: 'points', value: String(s.score ?? 0) }, snippet: `${s.comment_count ?? 0} comments. ${(s.tags ?? []).map((t) => `#${t}`).join(' ')} Discussion: ${s.comments_url ?? ''}` }))
  return rankedItems(rows, { siteId, sourceId, now: now() })
}
export default scrape
