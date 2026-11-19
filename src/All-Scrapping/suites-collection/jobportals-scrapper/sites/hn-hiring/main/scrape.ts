import { makeJob, type JobItem, type PoliteHttp } from '../../../../../tester-website-scrapers/shared-website-scraper'

const ENDPOINT = 'https://hn.algolia.com/api/v1/search_by_date?tags=story,author_whoishiring&hitsPerPage=20'

/** The monthly "Who is hiring?" threads from the HN Algolia API (thread links, not individual comments). */
export async function scrape(http: PoliteHttp, siteId = 'hn-hiring', sourceId = 'hn-hiring-threads', now: () => number = Date.now): Promise<{ items: JobItem[]; blocked?: string }> {
  const res = await http.get(ENDPOINT, { timeoutMs: 20000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `HTTP ${res.status}` }
  const hits = (JSON.parse(res.body) as { hits?: Array<Record<string, unknown>> }).hits ?? []
  const items = hits.filter((h) => /who is hiring/i.test(String(h.title ?? ''))).map((h) => makeJob({
    title: String(h.title), url: `https://news.ycombinator.com/item?id=${h.objectID}`, company: 'Hacker News',
    postedAt: h.created_at ? String(h.created_at) : null, snippet: `${h.num_comments ?? 0} comments`
  }, { siteId, sourceId, now }))
  return { items }
}
export default scrape
