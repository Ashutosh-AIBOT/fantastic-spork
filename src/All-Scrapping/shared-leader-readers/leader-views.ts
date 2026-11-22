import { contentHash, type PoliteHttp, type ScrapeItem } from '../tester-website-scrapers/shared-website-scraper'
import { parseLeaderSite } from './leader-facts'
import { dataOf, type LeadersFile } from './leader-data'

const ymd = (t: number): string => new Date(t).toISOString().slice(0, 10).replace(/-/g, '')
const compact = (n: number): string => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n))

/** How many people opened the person's Wikipedia article each of the last days (the official Wikimedia API): a measure of how much the world looked at them. */
export async function scrape(http: PoliteHttp, siteId: string, sourceId = siteId, now: () => number = Date.now, data?: LeadersFile): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const id = parseLeaderSite(siteId); const p = id && (data ?? dataOf(id.prefix)).people[id.slug]; if (!p?.wikipedia) return []
  const title = encodeURIComponent(p.wikipedia.replace(/ /g, '_'))
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${title}/daily/${ymd(now() - 8 * 86_400_000)}/${ymd(now() - 86_400_000)}`
  const res = await http.get(url, { timeoutMs: 20_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `Wikimedia answered ${res.status}.` }
  if (res.status >= 400) return []
  const stamp = new Date(now()).toISOString()
  const rows = (JSON.parse(res.body) as { items?: Array<{ timestamp: string; views: number }> }).items ?? []
  return rows.reverse().map((r, i) => { const day = `${r.timestamp.slice(0, 4)}-${r.timestamp.slice(4, 6)}-${r.timestamp.slice(6, 8)}`; return { title: `${p.name}: ${compact(r.views)} Wikipedia page views on ${day}`, url: `https://en.wikipedia.org/wiki/${title}`, publishedAt: `${day}T00:00:00Z`, snippet: '', sourceId, siteId, hash: contentHash([siteId, day]), fetchedAt: stamp, metric: { label: 'page views', value: compact(r.views) }, rank: i + 1, tag: 'Popularity' } })
}
export default scrape
