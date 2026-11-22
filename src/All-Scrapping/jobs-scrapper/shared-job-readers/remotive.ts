import { contentHash, type PoliteHttp, type ScrapeItem } from '../../tester-website-scrapers/shared-website-scraper'
import { toItem, type JobRow } from './ats'

/** Remotive's public API: remote jobs, newest first, with their category and stated pay. The API asks for a link back to remotive.com: every item links its own page there. */
export async function scrape(http: PoliteHttp, siteId = 'jb-remotive', sourceId = siteId, now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const res = await http.get('https://remotive.com/api/remote-jobs?limit=100', { timeoutMs: 20_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `Remotive answered ${res.status}.` }
  if (res.status >= 400) return []
  const stamp = new Date(now()).toISOString()
  const jobs = (JSON.parse(res.body) as { jobs?: Array<{ id: number; url: string; title: string; company_name: string; category?: string; job_type?: string; publication_date?: string; candidate_required_location?: string; salary?: string }> }).jobs ?? []
  const rows: JobRow[] = jobs.map((j) => ({ id: String(j.id), title: j.title, url: j.url, company: j.company_name, location: j.candidate_required_location || 'Remote', remote: true, postedAt: j.publication_date ? new Date(`${j.publication_date}Z`.replace('ZZ', 'Z')).toISOString() : null, pay: j.salary || null, team: [j.category, j.job_type].filter(Boolean).join(' · ') }))
  return rows.sort((a, b) => (b.postedAt ?? '').localeCompare(a.postedAt ?? '')).map((r) => ({ ...toItem(r, siteId, sourceId, stamp), hash: contentHash([siteId, r.id]) }))
}
export default scrape
