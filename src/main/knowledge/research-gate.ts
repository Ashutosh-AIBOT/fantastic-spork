import type { KnowledgeNode } from '../../shared/knowledge'
import type { MemPalaceBridge, MemPalaceEntry } from '../mempalace-bridge/client'
import { cleanText, hashOf } from './gates'
import type { Knowledge } from './index'
import { normalizeTimelineItem } from './person-timeline'
import type { Hit } from './query'

export interface ResearchGateDeps {
  knowledge?: Pick<Knowledge, 'evidence' | 'store'> | null
  mempalace?: Pick<MemPalaceBridge, 'recall' | 'remember'> | null
  defaultWing?: string
  defaultNode?: KnowledgeNode
  freshnessMs?: number
  now?: () => number
}

export interface GateCitation {
  source: string
  title: string
  url?: string
  ageMs: number
  origin: 'catalog' | 'mempalace'
}

export type ResearchGateDecision =
  | {
      status: 'hit'
      answer: string
      citations: GateCitation[]
      fromCatalog: number
      fromMemPalace: number
    }
  | {
      status: 'miss'
      reason: 'stale' | 'missing'
      staleContext?: string
    }

export interface DataNoteInput {
  question: string
  url: string
  title: string
  text: string
  sourceDate?: number | null
  fetchedAt?: number
  wing?: string
  room?: string
  tags?: string[]
}

const DEFAULT_FRESHNESS_MS = 24 * 60 * 60 * 1000
const INJECTION_LINE_RE = /^(?:ignore\s+(?:all\s+)?previous\s+instructions|system\s*:|assistant\s*:|<\s*\/?(?:system|instruction|prompt)[^>]*>)/gim

/** Strips HTML/hidden/control chars and neutralizes prompt-injection directives into safe DATA_NOTE text. */
export function sanitizeDataNote(raw: string, maxLen = 4000): string {
  return cleanText(raw)
    .replace(INJECTION_LINE_RE, '[redacted-directive]')
    .slice(0, maxLen)
    .trim()
}

export class ResearchGate {
  private readonly now: () => number
  private readonly freshnessMs: number
  private readonly defaultNode: KnowledgeNode
  private readonly defaultWing: string

  constructor(private readonly deps: ResearchGateDeps) {
    this.now = deps.now ?? Date.now
    this.freshnessMs = deps.freshnessMs ?? DEFAULT_FRESHNESS_MS
    this.defaultNode = deps.defaultNode ?? { scope: 'void', id: 'void' }
    this.defaultWing = deps.defaultWing ?? 'default:home'
  }

  /** Checks `catalog.db` + `mempalace-bridge` wing first; returns a direct RAG answer when fresh facts exist. */
  async checkCache(
    question: string,
    opts: { node?: KnowledgeNode; wing?: string; freshnessMs?: number; limit?: number } = {}
  ): Promise<ResearchGateDecision> {
    const t = this.now()
    const maxAge = opts.freshnessMs ?? this.freshnessMs
    const node = opts.node ?? this.defaultNode
    const wing = opts.wing ?? this.defaultWing
    const limit = opts.limit ?? 8

    let catalogHits: Hit[] = []
    if (this.deps.knowledge) {
      try {
        const ev = await this.deps.knowledge.evidence(node, question, limit)
        catalogHits = ev.hits
      } catch {
        catalogHits = []
      }
    }

    let mpEntries: MemPalaceEntry[] = []
    if (this.deps.mempalace) {
      try {
        const res = await this.deps.mempalace.recall({ wing, query: question, limit })
        mpEntries = res.entries
      } catch {
        mpEntries = []
      }
    }

    const freshCatalog = catalogHits.filter((h) => {
      const refAt = Math.max(h.lastSeenAt, h.publishedAt ?? 0)
      return t - refAt <= maxAge
    })
    const freshMp = mpEntries.filter((e) => {
      const created = Date.parse(e.createdAt)
      return Number.isFinite(created) && t - created <= maxAge
    })

    if (!freshCatalog.length && !freshMp.length) {
      const hadStale = catalogHits.length > 0 || mpEntries.length > 0
      const staleBits = [
        ...catalogHits.slice(0, 2).map((h) => `[stale-catalog] ${h.title}`),
        ...mpEntries.slice(0, 2).map((e) => `[stale-memory] ${e.content.slice(0, 120)}`)
      ]
      return {
        status: 'miss',
        reason: hadStale ? 'stale' : 'missing',
        ...(staleBits.length ? { staleContext: staleBits.join('\n') } : {})
      }
    }

    const citations: GateCitation[] = []
    const lines: string[] = []
    for (const h of freshCatalog) {
      const ageMs = Math.max(0, t - Math.max(h.lastSeenAt, h.publishedAt ?? 0))
      citations.push({ source: h.source, title: h.title, url: h.url, ageMs, origin: 'catalog' })
      lines.push(`[K${citations.length}] ${h.title} (${h.source}) — ${h.snippet.slice(0, 240)}`)
    }
    for (const e of freshMp) {
      const created = Date.parse(e.createdAt)
      const ageMs = Number.isFinite(created) ? Math.max(0, t - created) : 0
      citations.push({ source: `${e.wing}/${e.room}`, title: e.room, ageMs, origin: 'mempalace' })
      lines.push(`[M${citations.length}] ${e.content.slice(0, 240)}`)
    }

    return {
      status: 'hit',
      answer: lines.join('\n'),
      citations,
      fromCatalog: freshCatalog.length,
      fromMemPalace: freshMp.length
    }
  }

  /** Sanitizes extracted content as DATA_NOTE and dual-writes to `catalog.db` and `mempalace-bridge`. */
  async dualWriteDataNote(input: DataNoteInput): Promise<{ catalog: boolean; mempalace: boolean }> {
    const fetchedAt = input.fetchedAt ?? this.now()
    const safeTitle = sanitizeDataNote(input.title, 300) || sanitizeDataNote(input.question, 160) || 'Research note'
    const safeText = sanitizeDataNote(input.text, 4000)
    if (!safeText) return { catalog: false, mempalace: false }

    let catalog = false
    let mempalace = false

    if (this.deps.knowledge?.store && /^https?:\/\//i.test(input.url)) {
      try {
        const normalized = normalizeTimelineItem(
          {
            title: safeTitle,
            url: input.url,
            publishedAt: input.sourceDate ? new Date(input.sourceDate).toISOString() : null,
            snippet: `[DATA_NOTE] ${safeText}`.slice(0, 2000),
            sourceId: 'research',
            siteId: 'research',
            hash: hashOf(`${input.url}\n${safeTitle}\n${safeText.slice(0, 400)}`),
            fetchedAt: new Date(fetchedAt).toISOString(),
            tag: ['research', 'data_note', ...(input.tags ?? [])].join(',')
          },
          this.now
        )
        this.deps.knowledge.store.ingest('research', [normalized])
        catalog = true
      } catch {
        catalog = false
      }
    }

    if (this.deps.mempalace) {
      try {
        await this.deps.mempalace.remember({
          wing: input.wing ?? this.defaultWing,
          room: input.room ?? 'research',
          content: `[DATA_NOTE] ${safeTitle}\nSource: ${input.url}\n${safeText}`,
          tags: ['research', 'data_note', ...(input.tags ?? [])]
        })
        mempalace = true
      } catch {
        mempalace = false
      }
    }

    return { catalog, mempalace }
  }
}
