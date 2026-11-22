import { contentHash, type PoliteHttp, type ScrapeItem } from '../../tester-website-scrapers/shared-website-scraper'
import { iso, plain } from './text'

const THREADS = { 'hn-seeking-freelancer': { query: '"Ask HN: Freelancer? Seeking freelancer?"', tag: 'Seeking freelancer' }, 'hn-wants-hired': { query: '"Ask HN: Who wants to be hired?"', tag: 'Wants to be hired' } } as const
export type ThreadKind = keyof typeof THREADS
const API = 'https://hn.algolia.com/api/v1/search_by_date'

/** The newest posts of the latest monthly Hacker News thread of one kind (people asking for freelancers, or offering their work): the public Algolia API, two requests. Addresses written in a post are not copied. */
export async function readThread(http: PoliteHttp, kind: ThreadKind, siteId: string, sourceId: string, now: () => number): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const t = THREADS[kind]; const first = await http.get(`${API}?query=${encodeURIComponent(t.query)}&tags=story&hitsPerPage=1`, { timeoutMs: 20_000 })
  if (first.status === 403 || first.status === 429) return { items: [], blocked: `Hacker News search answered ${first.status}.` }
  const story = (JSON.parse(first.body || '{}') as { hits?: Array<{ objectID: string }> }).hits?.[0]?.objectID; if (!story) return []
  const res = await http.get(`${API}?tags=comment,story_${story}&hitsPerPage=60`, { timeoutMs: 20_000 })
  if (res.status >= 400) return []
  const stamp = new Date(now()).toISOString()
  return ((JSON.parse(res.body) as { hits?: Array<{ objectID: string; author?: string; comment_text?: string; created_at?: string; parent_id?: number }> }).hits ?? []).filter((h) => h.comment_text && String(h.parent_id) === story).map((h) => {
    const text = plain(h.comment_text!)
    return { title: text.slice(0, 110), url: `https://news.ycombinator.com/item?id=${h.objectID}`, publishedAt: iso(h.created_at), snippet: text.slice(0, 280), sourceId, siteId, hash: contentHash([siteId, h.objectID]), fetchedAt: stamp, author: h.author, tag: t.tag }
  })
}
