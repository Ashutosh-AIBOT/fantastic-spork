import { rankedItems, type PoliteHttp, type RankedRow, type ScrapeItem } from '../../../../tester-website-scrapers/shared-website-scraper'

const API = 'https://api.github.com/search/repositories'
const LISTS: ReadonlyArray<{ tag: string; extra: string }> = [{ tag: 'New this week', extra: '' }, { tag: 'Rust', extra: ' language:rust' }, { tag: 'Python', extra: ' language:python' }]
interface Repo { full_name: string; html_url: string; stargazers_count?: number; description?: string | null; language?: string | null; created_at?: string }
const DAY = 86_400_000

/** The repositories rising fastest: created in the last 7 days, most stars first (all languages, Rust and Python), with their stars. */
export async function scrape(http: PoliteHttp, siteId = 'github-com', sourceId = 'github-com', now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const since = new Date(now() - 7 * DAY).toISOString().slice(0, 10); const rows: RankedRow[] = []; let blocked = ''
  for (const { tag, extra } of LISTS) {
    const res = await http.get(`${API}?q=${encodeURIComponent(`created:>${since}${extra}`)}&sort=stars&order=desc&per_page=15`, { timeoutMs: 20_000 })
    if (res.status === 403 || res.status === 429) { blocked = `GitHub answered ${res.status} (its limit for reading without an account).`; continue }
    if (res.status >= 400) continue
    for (const r of (JSON.parse(res.body) as { items?: Repo[] }).items ?? []) rows.push({ id: r.full_name, title: r.full_name, url: r.html_url, at: r.created_at, tag, metric: { label: 'stars', value: (r.stargazers_count ?? 0).toLocaleString('en-US') }, snippet: `${r.language ? `${r.language}. ` : ''}${r.description ?? ''}` })
  }
  const items = rankedItems(rows, { siteId, sourceId, now: now() })
  return blocked && items.length === 0 ? { items, blocked } : items
}
export default scrape
