import type { JobItem, PoliteHttp } from '../../../../../tester-website-scrapers/shared-website-scraper'
import { parseSearch } from './parse'

/** What to look for: Naukri search words, newest first. */
export const QUERIES = ['python', 'artificial-intelligence', 'machine-learning', 'data-science']

const searchUrl = (q: string): string => `https://www.naukri.com/${q}-jobs?jobAge=1&sort=f`

/** Naukri's newest jobs for each search word. The page is rendered by the app's own browser (one page at a time, slowly); a bot check or block is reported as blocked. */
export async function scrape(http: PoliteHttp, siteId = 'naukri', sourceId = 'naukri', now: () => number = Date.now): Promise<{ items: JobItem[]; blocked?: string }> {
  const items: JobItem[] = []
  for (const q of QUERIES) {
    const res = await http.get(searchUrl(q), { timeoutMs: 45000 })
    if (res.status === 403 || res.status === 429) return { items, blocked: 'Naukri showed a check; waiting for the person' }
    items.push(...parseSearch(res.body, siteId, sourceId, now))
  }
  const seen = new Set<string>()
  return { items: items.filter((i) => (seen.has(i.hash) ? false : (seen.add(i.hash), true))) }
}
export default scrape
