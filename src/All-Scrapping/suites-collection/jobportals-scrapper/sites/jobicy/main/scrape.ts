import { makeJob, plainText, type JobItem, type PoliteHttp } from '../../../../../tester-website-scrapers/shared-website-scraper'

const ENDPOINT = 'https://jobicy.com/api/v2/remote-jobs?count=50'

/** Jobicy's public API. Terms: credit Jobicy with a direct link and send applicants to the original job URL. */
export async function scrape(http: PoliteHttp, siteId = 'jobicy', sourceId = 'jobicy-jobs', now: () => number = Date.now): Promise<{ items: JobItem[]; blocked?: string }> {
  const res = await http.get(ENDPOINT, { timeoutMs: 20000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `HTTP ${res.status}` }
  const raw = (JSON.parse(res.body) as { jobs?: Array<Record<string, unknown>> }).jobs ?? []
  const items = raw.filter((j) => j.jobTitle && j.url).slice(0, 50).map((j) => makeJob({
    title: String(j.jobTitle), url: String(j.url), company: String(j.companyName ?? ''), location: String(j.jobGeo ?? 'Remote'),
    remote: true, postedAt: j.pubDate ? String(j.pubDate) : null, snippet: plainText(j.jobExcerpt)
  }, { siteId, sourceId, now }))
  return { items }
}
export default scrape
