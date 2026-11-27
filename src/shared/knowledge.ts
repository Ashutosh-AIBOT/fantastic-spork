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
  /** In the encrypted archive: title and dates are here, the text comes back with Restore (Settings → Archive). */
  archived?: boolean
}

export interface KnowledgeStats { items: number; sources: number; stories: number; versions: number; runs: number; flagged: number; archived: number; firstSeenAt: number | null; lastSeenAt: number | null; dataVersion: number; imported: boolean }

export type KnowledgeNode = { scope: 'void' | 'planet' | 'workspace' | 'profile' | 'card'; id: string; name?: string }

const strip = (id: string): string => id.replace(/^[lL]\d+:/, '')

/**
 * Which knowledge level a card is (plan v4 scope): L1 The Void; L2–L8 everything under the planet; L9 workspace;
 * L10–L11 the profile; L12 its own websites. Shared by the Knowledge page and the MCP tools, so a card reaches the
 * same data everywhere.
 */
export function knowledgeNodeOf(ctx: { cardId: string; level: string; label?: string; path?: ReadonlyArray<{ level: string; id: string }> }): KnowledgeNode | null {
  const name = ctx.label
  switch (ctx.level) {
    case 'L1': return { scope: 'void', id: '', name }
    case 'L2': case 'L3': case 'L4': case 'L5': case 'L6': case 'L7': case 'L8': return { scope: 'planet', id: strip(ctx.cardId), name }
    case 'L9': return { scope: 'workspace', id: strip(ctx.cardId), name }
    case 'L10': return { scope: 'profile', id: strip(ctx.cardId), name }
    case 'L11': { const p = ctx.path?.find((s) => s.level === 'L10'); return p ? { scope: 'profile', id: strip(p.id), name } : null }
    case 'L12': return { scope: 'card', id: strip(ctx.cardId), name }
    default: return null
  }
}


/** Settings → Archive (plan v4 §U). */
export interface ArchiveSettingsView { account: string; repo: string; keepDays: number; allowPublic: boolean }
export interface ArchivePackView { id: string; source: string; month: string; kind: string; items: number; bytes: number; repo: string | null; uploadedAt: number | null; verifiedAt: number | null; removedLocalAt: number | null; createdAt: number }
export interface ArchiveView { settings: ArchiveSettingsView; candidates: Array<{ source: string; month: string; items: number }>; packs: ArchivePackView[] }
