/** Shared (renderer-safe) shapes of the knowledge store (plan v4). */

export type SummaryKind = 'numbers' | 'story' | 'foryou'
export type SummaryPeriod = 'day' | 'week' | 'month'
export const SUMMARY_KINDS: ReadonlyArray<{ id: SummaryKind; label: string; hint: string }> = [
  { id: 'numbers', label: 'Numbers', hint: 'counts, top stories, site health — free, always up to date' },
  { id: 'story', label: 'Story', hint: 'what happened, each sentence with its source' },
  { id: 'foryou', label: 'For you', hint: 'what matters to your goals and what to do next' }
]

export interface SummaryCite { n: number; id: number; title: string; url: string; source: string }

export interface SummaryView {
  id: number
  /** 'void' | 'planet:<id>' | 'workspace:<id>' | 'profile:<id>' | 'card:<id>' | 'site:<id>' */
  node: string
  kind: SummaryKind
  period: SummaryPeriod
  /** The period: YYYY-MM-DD (day, week's Monday) or YYYY-MM (month). */
  start: string
  text: string
  stats: Record<string, unknown> | null
  cites: SummaryCite[] | number[]
  /** When it was built (epoch ms) and how: 'sql' or 'ai'. */
  builtAt: number
  by: string | null
  dataVersion: number
  /** New data arrived after it was built. */
  stale: boolean
}

/** One search result with both times and where else it was reported. */
export interface KnowledgeHit {
  id: number; source: string; title: string; snippet: string; url: string
  publishedAt: number | null; publishedConf: string; firstSeenAt: number; lastSeenAt: number; versions: number
  importance: number; why: string | null; storyId: number | null; alsoReportedBy: string[]; score: number
}

export interface KnowledgeStats { items: number; sources: number; stories: number; versions: number; runs: number; flagged: number; archived: number; firstSeenAt: number | null; lastSeenAt: number | null; dataVersion: number; imported: boolean }

export type KnowledgeNode = { scope: 'void' | 'planet' | 'workspace' | 'profile' | 'card'; id: string; name?: string }
