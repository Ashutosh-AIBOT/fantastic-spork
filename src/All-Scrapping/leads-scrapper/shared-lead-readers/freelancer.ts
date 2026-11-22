import { contentHash, type PoliteHttp, type ScrapeItem } from '../../tester-website-scrapers/shared-website-scraper'
import { iso, plain } from './text'

interface Project { id: number; title: string; seo_url?: string; preview_description?: string; time_submitted?: number; currency?: { code?: string }; budget?: { minimum?: number; maximum?: number }; bid_stats?: { bid_count?: number }; type?: string }
const money = (p: Project): string => { const b = p.budget; const c = p.currency?.code ?? ''; return b && (b.minimum || b.maximum) ? `${b.minimum ?? ''}${b.maximum ? `–${b.maximum}` : ''} ${c}`.trim() : '' }

/** The newest active projects of Freelancer.com (its public projects API): what the client wants, the budget, how many have bid. */
export async function scrape(http: PoliteHttp, siteId = 'ld-freelancer-com', sourceId = siteId, now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const res = await http.get('https://www.freelancer.com/api/projects/0.1/projects/active/?limit=50&compact=true&sort_field=submitdate&sort_direction=desc', { timeoutMs: 20_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `Freelancer.com answered ${res.status}.` }
  if (res.status >= 400) return []
  const stamp = new Date(now()).toISOString()
  return ((JSON.parse(res.body) as { result?: { projects?: Project[] } }).result?.projects ?? []).filter((p) => p.title && p.seo_url).sort((a, b) => (b.time_submitted ?? 0) - (a.time_submitted ?? 0)).map((p) => {
    const budget = money(p)
    return { title: p.title, url: `https://www.freelancer.com/projects/${p.seo_url}`, publishedAt: iso(p.time_submitted), snippet: plain(p.preview_description ?? '').slice(0, 280), sourceId, siteId, hash: contentHash([siteId, String(p.id)]), fetchedAt: stamp, tag: p.type === 'hourly' ? 'Hourly' : 'Fixed price', ...(budget ? { metric: { label: 'budget', value: budget } } : {}) }
  })
}
export default scrape
