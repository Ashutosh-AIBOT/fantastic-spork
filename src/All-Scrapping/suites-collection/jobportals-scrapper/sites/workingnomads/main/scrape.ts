import { makeJob, plainText, type JobItem, type PoliteHttp } from '../../../../../tester-website-scrapers/shared-website-scraper'

const ENDPOINT = 'https://www.workingnomads.com/api/exposed_jobs/'

/** Working Nomads' public "exposed jobs" JSON. Links go to Working Nomads' own job pages. */
export async function scrape(http: PoliteHttp, siteId = 'workingnomads', sourceId = 'workingnomads', now: () => number = Date.now): Promise<{ items: JobItem[]; blocked?: string }> {
  const res = await http.get(ENDPOINT, { timeoutMs: 30000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `HTTP ${res.status}` }
  const raw = JSON.parse(res.body) as Array<Record<string, unknown>>
  const items = raw.filter((j) => j.title && j.url).slice(0, 100).map((j) => makeJob({
    title: String(j.title), url: String(j.url), company: String(j.company_name ?? ''), location: String(j.location ?? 'Remote'),
    remote: true, postedAt: j.pub_date ? new Date(String(j.pub_date)).toISOString() : null, snippet: plainText(j.description)
  }, { siteId, sourceId, now }))
  return { items }
}
export default scrape
