import { contentHash, parseFeed, type PoliteHttp, type RawItem } from '../../../shared-website-scraper'

export interface ScrapedItem extends RawItem {
  sourceId: string; siteId: string; hash: string; fetchedAt: string
}

const QUERY = 'https://export.arxiv.org/api/query?search_query=cat:cs.AI' +
  '&start=0&max_results=25&sortBy=submittedDate&sortOrder=descending'

/** The only site-specific logic: the arXiv endpoint and the item mapping.
 * Fetching, robots, rate limits, hashing and feed parsing come from the shared kit. */
export async function scrape(
  http: PoliteHttp,
  siteId = 'arxiv-org',
  sourceId = 'arxiv-org-31-1',
  now: () => number = Date.now
): Promise<ScrapedItem[]> {
  const res = await http.get(QUERY, { timeoutMs: 20000 })
  if (res.status === 403 || res.status === 429) return []
  return parseFeed(res.body).slice(0, 25).map((item) => ({
    ...item,
    sourceId,
    siteId,
    hash: contentHash([siteId, item.url]),
    fetchedAt: new Date(now()).toISOString()
  }))
}

export default scrape
