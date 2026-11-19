import { makeJob, pick, pickAll, splitBlocks, type JobItem, type PoliteHttp } from '../../../../../tester-website-scrapers/shared-website-scraper'

const PAGES = ['https://internshala.com/jobs/', 'https://internshala.com/internships/']
const CARD = /<div class="container-fluid individual_internship/

/** One Internshala listing page (server-rendered HTML) into jobs and internships. Pure: no network. */
export function parseListing(html: string, siteId: string, sourceId: string, now: () => number): JobItem[] {
  return splitBlocks(html, CARD).map((b): JobItem | null => {
    const path = pick(b, /class="job-title-href"[^>]*href="([^"]+)"/) || pick(b, /href="(\/(?:job|internship)\/detail\/[^"]+)"/)
    const title = pick(b, /class="job-title-href"[^>]*>([^<]+)</) || pick(b, /class="job-internship-name">([\s\S]*?)<\/h[23]>/)
    if (!path || !title) return null
    const at = b.search(/row-1-item\s+locations/)
    const locations = at < 0 ? [] : pickAll(b.slice(at, b.indexOf('<!-- /locations', at) > 0 ? b.indexOf('<!-- /locations', at) : at + 900), /<a[^>]*>([^<]*)<\/a>/).slice(0, 6)
    const salary = pick(b, /ic-16-money[^>]*><\/i>\s*<span[^>]*>([\s\S]*?)<\/span>/)
    const kind = pick(b, /employment_type="([^"]+)"/)
    return makeJob({
      title, url: new URL(path, 'https://internshala.com').toString(), company: pick(b, /class="company-name">([\s\S]*?)<\/p>/),
      location: locations.join(', '), remote: /work from home/i.test(b.slice(0, 1500)), salaryText: salary || null,
      experience: pick(b, /ic-16-briefcase[^>]*><\/i>\s*<span[^>]*>([\s\S]*?)<\/span>/) || undefined,
      skills: pickAll(b, /class=['"]job_skill['"]>([\s\S]*?)<\/div>/).slice(0, 12), employmentType: kind || undefined,
      portalJobId: pick(b, /internshipId="(\d+)"/) || undefined, postedAt: null, snippet: pick(b, /Key Responsibilities:([\s\S]*?)<\/div>/).slice(0, 200)
    }, { siteId, sourceId, now })
  }).filter((j): j is JobItem => j !== null)
}

/** Internshala's latest jobs and internships (two public listing pages, both allowed by its robots.txt). */
export async function scrape(http: PoliteHttp, siteId = 'internshala', sourceId = 'internshala', now: () => number = Date.now): Promise<{ items: JobItem[]; blocked?: string }> {
  const items: JobItem[] = []
  for (const page of PAGES) {
    const res = await http.get(page, { timeoutMs: 30000, maxBytes: 4_000_000 })
    if (res.status === 403 || res.status === 429) return { items, blocked: `HTTP ${res.status}` }
    items.push(...parseListing(res.body, siteId, sourceId, now))
  }
  const seen = new Set<string>()
  return { items: items.filter((i) => (seen.has(i.hash) ? false : (seen.add(i.hash), true))).slice(0, 100) }
}
export default scrape
