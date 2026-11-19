import { makeJob, plainText, type JobItem, type PoliteHttp } from '../../../../../tester-website-scrapers/shared-website-scraper'

const ENDPOINT = 'https://www.arbeitnow.com/api/job-board-api'

/** Arbeitnow's public job-board API. */
export async function scrape(http: PoliteHttp, siteId = 'arbeitnow', sourceId = 'arbeitnow-jobs', now: () => number = Date.now): Promise<{ items: JobItem[]; blocked?: string }> {
  const res = await http.get(ENDPOINT, { timeoutMs: 30000, maxBytes: 4_000_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `HTTP ${res.status}` }
  const raw = (JSON.parse(res.body) as { data?: Array<Record<string, unknown>> }).data ?? []
  const items = raw.filter((j) => j.title && j.url).slice(0, 100).map((j) => makeJob({
    title: String(j.title), url: String(j.url), company: String(j.company_name ?? ''), location: String(j.location ?? ''),
    remote: j.remote === true, postedAt: j.created_at ? new Date(Number(j.created_at) * 1000).toISOString() : null,
    snippet: plainText(j.description)
  }, { siteId, sourceId, now }))
  return { items }
}
export default scrape
