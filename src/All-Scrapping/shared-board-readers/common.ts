import { contentHash, type PoliteHttp, type ScrapeItem } from '../tester-website-scrapers/shared-website-scraper'

export type Out = ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }
export interface Ctx { http: PoliteHttp; siteId: string; sourceId: string; now: () => number }
/** One item, with the fields every reader fills; `key` makes its hash (the same key is the same item, so a repeated read adds nothing). */
export function item(c: Ctx, key: unknown[], f: { title: string; url: string; publishedAt?: string | null; snippet?: string; metric?: { label: string; value: string }; tag?: string; rank?: number }): ScrapeItem {
  return { title: f.title.slice(0, 240), url: f.url, publishedAt: f.publishedAt ?? null, snippet: (f.snippet ?? '').slice(0, 300), sourceId: c.sourceId, siteId: c.siteId, hash: contentHash([c.siteId, ...key.map(String)]), fetchedAt: new Date(c.now()).toISOString(), ...(f.metric ? { metric: f.metric } : {}), ...(f.tag ? { tag: f.tag } : {}), ...(f.rank !== undefined ? { rank: f.rank } : {}) }
}
/** A JSON answer, or the reason it is not one ("blocked" for 403/429, nothing for other errors). */
export async function getJson(c: Ctx, url: string, maxBytes = 2_000_000, timeoutMs = 60_000): Promise<{ json: unknown } | { blocked: string } | null> {
  const res = await c.http.get(url, { timeoutMs, maxBytes })
  if (res.status === 403 || res.status === 429) return { blocked: `${new URL(url).hostname} answered ${res.status}.` }
  if (res.status >= 400) return null
  try { return { json: JSON.parse(res.body) } } catch { return null }
}
export const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null)
/** 59953.1 -> "59,953.10"; 0.00001234 -> "0.00001234"; big numbers get a unit (1.2 trillion). */
export function fmt(v: number): string {
  if (!Number.isFinite(v)) return 'n/a'
  const a = Math.abs(v)
  if (a >= 1e12) return `${(v / 1e12).toFixed(2)} trillion`; if (a >= 1e9) return `${(v / 1e9).toFixed(2)} billion`; if (a >= 1e6) return `${(v / 1e6).toFixed(2)} million`
  if (a >= 1) return v.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 }); if (a === 0) return '0'
  return v.toPrecision(4).replace(/0+$/, '')
}
export const pct = (v: number | null): string => (v === null ? 'n/a' : `${v > 0 ? '+' : ''}${v.toFixed(2)}%`)
