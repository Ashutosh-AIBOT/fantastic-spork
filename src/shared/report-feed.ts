import { localDay } from './report-centre'

/** One job or lead, the same shape from every source, as the Report Centre pages and the MCP show it. */
export interface FeedItem {
  id: string; title: string; org: string; url: string; source: string; location: string; remote: boolean
  salary: string | null; snippet: string
  /** What the job says about the years it wants ("1-3 Yrs"), and a note such as "experience not stated". */
  experience?: string; note?: string
  /** When the source says it was posted (ms), or null. `seenAt` is when this app first read it. */
  postedAt: number | null; seenAt: number
  /** 0-100 against the person's profile, or null when there is no profile to score by. */
  score: number | null; why: string[]; applied: boolean
}
export type FeedKind = 'jobs' | 'leads'
export interface FeedQuery { kind: FeedKind; /** Whose choices apply (jobs only): the person's roles, years, places. */ personId?: string; day?: string; text?: string; source?: string; remote?: boolean; minScore?: number; sort?: 'best' | 'new'; page?: number; pageSize?: number }
export interface FeedPage { items: FeedItem[]; total: number; page: number; pages: number; sources: Array<{ name: string; n: number }>; counts: { today: number; yesterday: number; all: number }; scored: boolean; /** Jobs hidden by the person's own choices, by reason. */ hidden?: Record<string, number>; /** What the scores are based on (set by main). */ basis?: string; updatedAt: number }

export const PAGE_SIZE = 25
/** The day an item counts for: when it was posted, else when it was first read. */
export const dayOfItem = (i: FeedItem): string => localDay(i.postedAt ?? i.seenAt)
const canon = (u: string): string => { try { const x = new URL(u); return `${x.hostname.replace(/^www\./, '')}${x.pathname.replace(/\/$/, '')}`.toLowerCase() } catch { return u.toLowerCase() } }
const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** The same job listed twice (same link, or same company + title + place) is one; the entry with the better score and more detail stays. */
export function dedupeFeed(items: readonly FeedItem[]): FeedItem[] {
  const seen = new Map<string, FeedItem>()
  const better = (a: FeedItem, b: FeedItem): FeedItem => ((b.score ?? -1) > (a.score ?? -1) || ((b.score ?? -1) === (a.score ?? -1) && b.snippet.length > a.snippet.length) ? b : a)
  for (const i of items) {
    const keys = [`u:${canon(i.url)}`, `t:${norm(i.org)}|${norm(i.title)}|${norm(i.location)}`]
    const hit = keys.map((k) => seen.get(k)).find(Boolean)
    const keep = hit ? better(hit, i) : i
    for (const k of keys) seen.set(k, keep)
  }
  return [...new Set(seen.values())]
}

/** Filters, orders and pages the feed. `day` is today, yesterday, all or YYYY-MM-DD; sorting is best fit first (when there are scores) or newest first. */
export function queryFeed(all: readonly FeedItem[], q: FeedQuery, now: number): FeedPage {
  const today = localDay(now); const yest = localDay(now - 86_400_000)
  const text = (q.text ?? '').toLowerCase().trim()
  const base = all.filter((i) => (!q.source || i.source === q.source) && (q.remote === undefined || i.remote === q.remote) && (q.minScore === undefined || (i.score ?? 0) >= q.minScore) && (!text || `${i.title} ${i.org} ${i.location} ${i.snippet}`.toLowerCase().includes(text)))
  const want = q.day === 'today' ? today : q.day === 'yesterday' ? yest : q.day && q.day !== 'all' ? q.day : null
  const rows = want ? base.filter((i) => dayOfItem(i) === want) : base
  const scored = all.some((i) => i.score !== null)
  const byNew = (a: FeedItem, b: FeedItem): number => (b.postedAt ?? b.seenAt) - (a.postedAt ?? a.seenAt)
  const sorted = [...rows].sort(q.sort === 'new' || !scored ? byNew : (a, b) => (b.score ?? -1) - (a.score ?? -1) || byNew(a, b))
  const size = Math.min(Math.max(q.pageSize ?? PAGE_SIZE, 5), 100)
  const pages = Math.max(1, Math.ceil(sorted.length / size)); const page = Math.min(Math.max(q.page ?? 1, 1), pages)
  const bySource = new Map<string, number>(); for (const i of base) bySource.set(i.source, (bySource.get(i.source) ?? 0) + 1)
  return {
    items: sorted.slice((page - 1) * size, page * size), total: sorted.length, page, pages,
    sources: [...bySource].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 40),
    counts: { today: base.filter((i) => dayOfItem(i) === today).length, yesterday: base.filter((i) => dayOfItem(i) === yest).length, all: base.length }, scored, updatedAt: now
  }
}
