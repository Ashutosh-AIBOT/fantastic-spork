import { localDay } from './report-centre'

/** Daily GitHub sync: three kinds of data, three repos, one file per day. */
export type RepoKey = 'public' | 'jobs' | 'private' | 'research'
export const REPO_KEYS: readonly RepoKey[] = ['public', 'jobs', 'private', 'research']
/** Repos that must be private on GitHub (the app refuses to push to them otherwise). */
export const PRIVATE_REPOS: readonly RepoKey[] = ['private', 'research']
export interface SyncSettings {
  enabled: boolean
  /** The GitHub account that owns each repo (the owner's own split: scraped data and logs on one, research on another). */
  accounts: Record<RepoKey, string>
  repos: Record<RepoKey, string>
  /** The owner's click for each repo: nothing is pushed to a repo until it is approved. */
  approved: Record<RepoKey, boolean>
  /** What to do per kind: push the plain public data, or encrypt it too, or do not push. `logs` is always sealed unless set to `plain` by the owner. */
  mode: { news: 'plain' | 'encrypted' | 'off'; jobs: 'plain' | 'encrypted' | 'off'; logs: 'encrypted' | 'plain' | 'off'; research: 'encrypted' | 'plain' | 'off' }
  /** The daily run (push, check, clean) starts after this time; a laptop that was off catches up. */ pushTime: string; cleanScraperHistory: boolean
}
export const DEFAULT_SYNC: SyncSettings = {
  enabled: false, accounts: { public: 'yamiclaws', jobs: 'yamiclaws', private: 'yamiclaws', research: 'yamilogic' }, repos: { public: 'cosmic-public-data', jobs: 'cosmic-jobs-archive', private: 'cosmic-private-logs', research: 'cosmic-research' },
  approved: { public: false, jobs: false, private: false, research: false }, mode: { news: 'plain', jobs: 'plain', logs: 'encrypted', research: 'encrypted' }, pushTime: '02:00', cleanScraperHistory: true
}
/** Retention in days (the owner's rules): related jobs/leads/news wait 7 days locally, everything else 2; important items go at once and are kept for all time. */
export const RETENTION = { related: 7, other: 2 } as const
const DAY_MS = 86_400_000

/** One raw scraped item as it is written to a public file: title, short snippet, link and metadata only, never a copied article. */
export interface PublicRecord { site: string; title: string; snippet: string; url: string; publishedAt?: number; seenAt: number }
export const toPublicRecord = (r: { site: string; title: string; snippet?: string; url: string; publishedAt?: number; seenAt: number }): PublicRecord => ({ site: r.site, title: r.title.replace(/\s+/g, ' ').trim().slice(0, 200), snippet: (r.snippet ?? '').replace(/\s+/g, ' ').trim().slice(0, 240), url: r.url, ...(r.publishedAt ? { publishedAt: r.publishedAt } : {}), seenAt: r.seenAt })

/** `<group>/YYYY/MM/YYYY-MM-DD.<part>.jsonl` — a new file every day, never rewritten. */
export const dayPath = (group: string, day: string, part: string, ext = 'jsonl'): string => `${group}/${day.slice(0, 4)}/${day.slice(5, 7)}/${day}.${part}.${ext}`

/** Is a part of a day old enough to leave this laptop? Related parts wait 7 days, others 2; the day itself is never pushed while it is still being written. */
export function partDue(day: string, related: boolean, now: number): boolean {
  const age = Math.floor((new Date(localDay(now)).getTime() - new Date(day).getTime()) / DAY_MS)
  return age >= (related ? RETENTION.related : RETENTION.other)
}

export interface LedgerEntry { repo: RepoKey; bytes: number; sha: string; at: number; verified: boolean }
export type Ledger = Record<string, LedgerEntry>
/** Local data that may be removed: a history day whose related and other parts are BOTH verified on GitHub (or that had no related part). Nothing is removed that was not sent. */
export function removable(days: ReadonlyArray<{ key: string; day: string; paths: readonly string[] }>, ledger: Ledger, now: number): string[] {
  return days.filter((d) => localDay(now) !== d.day && d.paths.every((p) => ledger[p]?.verified === true)).map((d) => d.key)
}

/** The one-line summary of a run, for Xomni Work and the cleaning report. */
export interface SyncReport { day: string; at: number; pushed: Array<{ repo: RepoKey; path: string; bytes: number }>; waiting: Array<{ repo: RepoKey; path: string; why: string }>; removed: number; freedBytes: number; errors: string[]; note: string }
export const reportLine = (r: SyncReport): string => `GitHub sync: ${r.pushed.length} files pushed, ${r.waiting.length} waiting, ${r.removed} local days cleaned (${Math.round(r.freedBytes / 1024)} KB), ${r.errors.length} errors`

/** What the GitHub & cleaning page receives. */
export interface SyncView { settings: SyncSettings; pushedFiles: number; pushedBytes: number; outbox: number; reports: SyncReport[] }
