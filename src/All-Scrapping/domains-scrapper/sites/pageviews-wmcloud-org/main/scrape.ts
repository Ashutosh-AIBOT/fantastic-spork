import { contentHash, type PoliteHttp, type ScrapeItem } from '../../../../tester-website-scrapers/shared-website-scraper'

const API = 'https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access'
const MAX = 25
/** Pages that are the site itself, not subjects people looked up. */
const NOT_A_SUBJECT = /^(Main_Page|Special:|Wikipedia:|Help:|Portal:|File:|Category:|Talk:|User:|Template:)/
const num = (n: number): string => n.toLocaleString('en-US')

/** The day (UTC) a top list is asked for: yesterday, the newest complete one. */
export const dayPath = (now: number): string => new Date(now - 86_400_000).toISOString().slice(0, 10).replace(/-/g, '/')

/**
 * The most viewed subjects on English Wikipedia yesterday, from Wikimedia's own public API (the website of the same name only draws this list in a script page).
 * One item for each subject with its views and its place in the list; the site's own pages (Main Page, Special pages) are left out.
 */
export async function scrape(http: PoliteHttp, siteId = 'pageviews-wmcloud-org', sourceId = 'pageviews-wmcloud-org', now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const day = dayPath(now())
  const res = await http.get(`${API}/${day}`, { timeoutMs: 20_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `Wikimedia answered ${res.status}.` }
  if (res.status >= 400) return []
  const stamp = new Date(now()).toISOString()
  const list = (JSON.parse(res.body) as { items?: Array<{ articles?: Array<{ article: string; views: number; rank: number }> }> }).items?.[0]?.articles ?? []
  return list.filter((a) => !NOT_A_SUBJECT.test(a.article)).slice(0, MAX).map((a): ScrapeItem => ({
    title: a.article.replace(/_/g, ' '), url: `https://en.wikipedia.org/wiki/${encodeURIComponent(a.article).replace(/%3A/g, ':')}`, publishedAt: `${day.replace(/\//g, '-')}T00:00:00.000Z`,
    snippet: `${num(a.views)} views on English Wikipedia (rank ${a.rank} of the day).`, sourceId, siteId, hash: contentHash([siteId, day, a.article]), fetchedAt: stamp,
    metric: { label: 'views', value: num(a.views) }, rank: a.rank, tag: 'EN'
  }))
}
export default scrape
