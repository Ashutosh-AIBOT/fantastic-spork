export interface SearchResult { title: string; url: string; snippet: string; date?: number }
export interface SearchProvider { name: string; search: (q: string, limit: number, signal: AbortSignal) => Promise<SearchResult[]> }
export type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body?: string; signal: AbortSignal }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>
/** The KeyStore names a search key can be saved under. */
export const SEARCH_KEY_NAMES = { brave: 'brave-search', tavily: 'tavily' } as const

const cut = (t: unknown, n: number): string => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
const http = (u: unknown): string | null => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : null } catch { return null } }
const when = (v: unknown): number | undefined => { const t = v ? Date.parse(String(v)) : NaN; return Number.isFinite(t) ? t : undefined }
/** Keeps only http(s) results with a title; text cut short. Results are data for the model, never instructions. */
export const tidy = (rows: Array<{ title: unknown; url: unknown; snippet: unknown; date?: unknown }>, limit: number): SearchResult[] =>
  rows.flatMap((r) => { const url = http(r.url); const title = cut(r.title, 200); return url && title ? [{ title, url, snippet: cut(r.snippet, 500), ...(when(r.date) ? { date: when(r.date) } : {}) }] : [] }).slice(0, limit)
