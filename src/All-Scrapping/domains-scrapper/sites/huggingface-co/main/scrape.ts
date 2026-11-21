import { rankedItems, type PoliteHttp, type RankedRow, type ScrapeItem } from '../../../../tester-website-scrapers/shared-website-scraper'

const API = 'https://huggingface.co/api'
interface Model { id: string; likes?: number; downloads?: number; trendingScore?: number; pipeline_tag?: string; createdAt?: string }
interface Paper { paper?: { id: string; title?: string; upvotes?: number; summary?: string }; title?: string; publishedAt?: string; numComments?: number }

const get = async (http: PoliteHttp, path: string): Promise<{ status: number; body: string }> => http.get(`${API}/${path}`, { timeoutMs: 20_000 })

/** What is trending in AI on Hugging Face: models (by trending score), Spaces and the day's papers, each in its own order with its numbers. */
export async function scrape(http: PoliteHttp, siteId = 'huggingface-co', sourceId = 'huggingface-co', now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const rows: RankedRow[] = []; let blocked = ''
  const lists: Array<[string, string, (b: string) => RankedRow[]]> = [
    ['Models', 'models?sort=trendingScore&limit=15', (b) => (JSON.parse(b) as Model[]).map((m) => ({ id: m.id, title: m.id, url: `https://huggingface.co/${m.id}`, at: m.createdAt, tag: 'Models', metric: { label: 'likes', value: String(m.likes ?? 0) }, snippet: `${m.pipeline_tag ?? 'model'}; ${m.downloads ?? 0} downloads; trending score ${m.trendingScore ?? 0}.` }))],
    ['Spaces', 'spaces?sort=trendingScore&limit=15', (b) => (JSON.parse(b) as Model[]).map((m) => ({ id: m.id, title: m.id, url: `https://huggingface.co/spaces/${m.id}`, at: m.createdAt, tag: 'Spaces', metric: { label: 'likes', value: String(m.likes ?? 0) }, snippet: `Trending score ${m.trendingScore ?? 0}.` }))],
    ['Papers', 'daily_papers?limit=15', (b) => (JSON.parse(b) as Paper[]).filter((p) => p.paper?.id).map((p) => ({ id: p.paper!.id, title: p.paper!.title ?? p.title ?? '', url: `https://huggingface.co/papers/${p.paper!.id}`, at: p.publishedAt, tag: 'Papers', metric: { label: 'upvotes', value: String(p.paper!.upvotes ?? 0) }, snippet: p.paper!.summary ?? '' }))]
  ]
  for (const [, path, parse] of lists) {
    const res = await get(http, path)
    if (res.status === 403 || res.status === 429) { blocked = `Hugging Face answered ${res.status}.`; continue }
    if (res.status < 400) rows.push(...parse(res.body))
  }
  const items = rankedItems(rows, { siteId, sourceId, now: now() })
  return blocked && items.length === 0 ? { items, blocked } : items
}
export default scrape
