import { contentHash, type PoliteHttp } from '../../../../../tester-website-scrapers/shared-website-scraper'

export interface JobItem {
  title: string; url: string; publishedAt: string | null; snippet: string
  sourceId: string; siteId: string; hash: string; fetchedAt: string
  company: string; location: string; remote: boolean; salaryText: string | null
  postedAt: string | null; applyUrl: string
}

/** Remote OK's official API. Missing values stay ''/null — nothing is invented. */
export async function scrape(
  http: PoliteHttp,
  siteId = 'remoteok',
  sourceId = 'remoteok-jobs',
  now: () => number = Date.now
): Promise<JobItem[]> {
  const res = await http.get('https://remoteok.com/api', { timeoutMs: 20000 })
  if (res.status === 403 || res.status === 429) return []
  const raw = JSON.parse(res.body) as Array<Record<string, unknown>>
  const at = new Date(now()).toISOString()
  return raw.filter((j) => j.id && j.position).slice(0, 100).map((j) => {
    const applyUrl = String(j.url ?? '')
    const postedAt = j.date ? String(j.date) : null
    return {
      title: String(j.position), url: applyUrl, publishedAt: postedAt,
      snippet: String(j.description ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200),
      sourceId, siteId, hash: contentHash([siteId, applyUrl]), fetchedAt: at,
      company: String(j.company ?? ''), location: String(j.location ?? 'Remote'), remote: true,
      salaryText: j.salary_min ? `${j.salary_min}-${j.salary_max ?? ''}` : null,
      postedAt, applyUrl
    }
  })
}

export default scrape
