import { rankedItems, type PoliteHttp, type RankedRow, type ScrapeItem } from '../../../../tester-website-scrapers/shared-website-scraper'

const API = 'https://crates.io/api/v1/crates?sort=recent-downloads&per_page=15'
interface Crate { name: string; description?: string | null; recent_downloads?: number; max_version?: string; updated_at?: string }
const compact = (n: number): string => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n.toLocaleString('en-US'))

/** The Rust libraries people download most right now (last 90 days), in their own order, with downloads. */
export async function scrape(http: PoliteHttp, siteId = 'crates-io', sourceId = 'crates-io', now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const res = await http.get(API, { timeoutMs: 20_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `crates.io answered ${res.status}.` }
  if (res.status >= 400) return []
  const rows: RankedRow[] = ((JSON.parse(res.body) as { crates?: Crate[] }).crates ?? []).map((c) => ({ id: c.name, title: c.name, url: `https://crates.io/crates/${c.name}`, at: c.updated_at, tag: 'Most downloaded', metric: { label: 'downloads', value: compact(c.recent_downloads ?? 0) }, snippet: `${c.max_version ? `v${c.max_version}. ` : ''}${c.description ?? ''}` }))
  return rankedItems(rows, { siteId, sourceId, now: now() })
}
export default scrape
