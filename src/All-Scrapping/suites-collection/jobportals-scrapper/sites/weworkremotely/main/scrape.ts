import { makeJob, parseFeed, type JobItem, type PoliteHttp } from '../../../../../tester-website-scrapers/shared-website-scraper'

const ENDPOINT = 'https://weworkremotely.com/remote-jobs.rss'

/** We Work Remotely's public RSS feed. Titles come as "Company: Job title". */
export async function scrape(http: PoliteHttp, siteId = 'weworkremotely', sourceId = 'weworkremotely-jobs', now: () => number = Date.now): Promise<{ items: JobItem[]; blocked?: string }> {
  const res = await http.get(ENDPOINT, { timeoutMs: 30000, maxBytes: 4_000_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `HTTP ${res.status}` }
  const items = parseFeed(res.body).slice(0, 100).map((i) => {
    const cut = i.title.indexOf(': ')
    return makeJob({
      title: cut > 0 ? i.title.slice(cut + 2) : i.title, company: cut > 0 ? i.title.slice(0, cut) : '', url: i.url,
      remote: true, postedAt: i.publishedAt, snippet: i.snippet
    }, { siteId, sourceId, now })
  })
  return { items }
}
export default scrape
