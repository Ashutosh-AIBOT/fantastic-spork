import { makeJob, parseFeed, type JobItem, type PoliteHttp } from '../../../../../tester-website-scrapers/shared-website-scraper'

const ENDPOINT = 'https://himalayas.app/jobs/rss'
const tag = (block: string, name: string): string => new RegExp(`<himalayasJobs:${name}>([\\s\\S]*?)</himalayasJobs:${name}>`).exec(block)?.[1]?.trim() ?? ''

/** Himalayas' public RSS feed (robots.txt allows it; the /apply and paged URLs are not touched). */
export async function scrape(http: PoliteHttp, siteId = 'himalayas', sourceId = 'himalayas', now: () => number = Date.now): Promise<{ items: JobItem[]; blocked?: string }> {
  const res = await http.get(ENDPOINT, { timeoutMs: 30000, maxBytes: 4_000_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `HTTP ${res.status}` }
  const blocks = [...res.body.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]!)
  const feed = parseFeed(res.body)
  const items = feed.slice(0, 100).map((i, n) => makeJob({
    title: i.title, url: i.url, company: tag(blocks[n] ?? '', 'companyName'), location: tag(blocks[n] ?? '', 'locationRestriction') || 'Remote',
    remote: true, postedAt: i.publishedAt ? new Date(i.publishedAt).toISOString() : null, snippet: i.snippet
  }, { siteId, sourceId, now }))
  return { items }
}
export default scrape
