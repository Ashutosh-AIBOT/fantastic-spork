import type { DatabaseSync } from 'node:sqlite'
import { wordsOf } from './gates'

/** The sources a caller may read: a list (its cards' websites), or null for The Void (everything). */
export type Scope = readonly string[] | null

export interface Hit {
  id: number; source: string; title: string; snippet: string; url: string
  publishedAt: number | null; publishedConf: string; firstSeenAt: number; lastSeenAt: number; versions: number
  importance: number; why: string | null; storyId: number | null; alsoReportedBy: string[]; score: number
  /** In the encrypted archive (title and dates kept here; the text comes back with Restore). */
  archived?: boolean
}

export interface SearchOptions { from?: number; to?: number; axis?: 'event' | 'seen'; limit?: number; perSource?: number; halfLifeDays?: number; now?: number; /** Also archived items (by title), marked `archived`. */ includeArchived?: boolean; /** Nearest items by meaning (from vectors.nearest), fused as a third ranking. */ vectorHits?: ReadonlyArray<{ id: number; sim: number }> }

const RRF_K = 60
const MAX_ROWS = 500

/** The scope as SQL: `source_id IN (SELECT value FROM json_each(?))`, or nothing for The Void. */
function scopeSql(scope: Scope, col = 'i.source_id'): { sql: string; args: string[] } {
  return scope === null ? { sql: '1', args: [] } : { sql: `${col} IN (SELECT value FROM json_each(?))`, args: [JSON.stringify(scope)] }
}

/** A safe FTS5 query from free text: each word quoted (no operators from the text ever reach FTS), prefix-matched, OR-ed. */
export function ftsQuery(text: string): string | null {
  const words = [...new Set(wordsOf(text))].slice(0, 12)
  return words.length ? words.map((w) => `"${w.replace(/"/g, '')}"*`).join(' OR ') : null
}

type Row = { state: string; id: number; source_id: string; title: string; snippet: string; canonical_url: string; published_at: number | null; published_conf: string; first_seen_at: number; last_seen_at: number; versions: number; importance: number; importance_why: string | null; story_id: number | null; sources_n: number | null; rel: number }

/**
 * Hybrid search inside a scope (plan v4 §G): keyword relevance (FTS5 BM25, title weighted ×3) fused by Reciprocal
 * Rank Fusion (k = 60) with importance and recency, × story corroboration; then at most `perSource` per site and one
 * item per story (the others become "also reported by"). Time window on event time or on when we saw it.
 * Without words (e.g. "what's new") it ranks by importance and recency only. Vectors join the fusion when present.
 */
export function search(db: DatabaseSync, scope: Scope, text: string, o: SearchOptions = {}): Hit[] {
  const now = o.now ?? Date.now()
  const limit = Math.min(o.limit ?? 12, 100)
  const s = scopeSql(scope)
  const col = o.axis === 'seen' ? 'i.first_seen_at' : 'COALESCE(i.published_at, i.first_seen_at)'
  const win = `${o.from !== undefined ? ` AND ${col} >= ${Math.floor(o.from)}` : ''}${o.to !== undefined ? ` AND ${col} < ${Math.floor(o.to)}` : ''}`
  const q = ftsQuery(text)
  const arch = o.includeArchived ? '' : " AND i.state != 'archive'"
  const base = `SELECT i.state, i.id, i.source_id, i.title, i.snippet, i.canonical_url, i.published_at, i.published_conf, i.first_seen_at, i.last_seen_at, i.versions, i.importance, i.importance_why, i.story_id, st.sources_n`
  const rows = (q
    ? db.prepare(`${base}, bm25(items_fts, 3.0, 1.0) AS rel FROM items_fts JOIN items i ON i.id = items_fts.rowid LEFT JOIN stories st ON st.id = i.story_id WHERE items_fts MATCH ? AND ${s.sql}${arch}${win} ORDER BY rel LIMIT ${MAX_ROWS}`).all(q, ...s.args)
    : db.prepare(`${base}, 0 AS rel FROM items i LEFT JOIN stories st ON st.id = i.story_id WHERE ${s.sql}${arch}${win} ORDER BY ${col} DESC LIMIT ${MAX_ROWS}`).all(...s.args)) as Row[]
  if (o.vectorHits?.length) { // meaning-based hits the words did not find
    const have = new Set(rows.map((r) => r.id)); const missing = o.vectorHits.map((h) => h.id).filter((id) => !have.has(id))
    if (missing.length) rows.push(...(db.prepare(`${base}, 0 AS rel FROM items i LEFT JOIN stories st ON st.id = i.story_id WHERE i.id IN (SELECT value FROM json_each(?)) AND ${s.sql}${arch}${win}`).all(JSON.stringify(missing), ...s.args) as Row[]))
  }
  if (!rows.length) return []
  const byVec = new Map((o.vectorHits ?? []).map((h, i) => [h.id, i + 1]))
  const half = (o.halfLifeDays ?? 3) * 86_400_000
  const rankOf = (sorted: Row[]): Map<number, number> => new Map(sorted.map((r, i) => [r.id, i + 1]))
  const byRel = rankOf([...rows].sort((a, b) => a.rel - b.rel))
  const byImp = rankOf([...rows].sort((a, b) => b.importance - a.importance))
  const byNew = rankOf([...rows].sort((a, b) => (b.published_at ?? b.first_seen_at) - (a.published_at ?? a.first_seen_at)))
  const scored = rows.map((r) => {
    const age = Math.max(0, now - (r.published_at ?? r.first_seen_at))
    const recency = 0.5 + 0.5 * Math.pow(0.5, age / half)
    const rel = q && r.rel !== 0 ? 2 / (RRF_K + byRel.get(r.id)!) : 0
    const fused = rel + (byVec.has(r.id) ? 2 / (RRF_K + byVec.get(r.id)!) : 0) + 1 / (RRF_K + byImp.get(r.id)!) + 1 / (RRF_K + byNew.get(r.id)!)
    return { r, score: fused * recency * (1 + 0.15 * Math.min(4, (r.sources_n ?? 1) - 1)) }
  }).sort((a, b) => b.score - a.score)
  const perSource = new Map<string, number>()
  const stories = new Map<number, Hit>()
  const out: Hit[] = []
  for (const { r, score } of scored) {
    if (r.story_id !== null && stories.has(r.story_id)) { const h = stories.get(r.story_id)!; if (!h.alsoReportedBy.includes(r.source_id) && r.source_id !== h.source) h.alsoReportedBy.push(r.source_id); continue }
    if ((perSource.get(r.source_id) ?? 0) >= (o.perSource ?? 3)) continue
    if (out.length >= limit) continue
    perSource.set(r.source_id, (perSource.get(r.source_id) ?? 0) + 1)
    const h: Hit = { id: r.id, source: r.source_id, title: r.title, snippet: r.snippet, url: r.canonical_url, publishedAt: r.published_at, publishedConf: r.published_conf, firstSeenAt: r.first_seen_at, lastSeenAt: r.last_seen_at, versions: r.versions, importance: r.importance, why: r.importance_why, storyId: r.story_id, alsoReportedBy: [], score: Math.round(score * 1e6) / 1e6, ...(r.state === 'archive' ? { archived: true } : {}) }
    out.push(h)
    if (r.story_id !== null) stories.set(r.story_id, h)
  }
  return out
}

const CAP = 200
const bad = (m: string): never => { throw new Error(m) }
const ms = (v: unknown, name: string): number => { const n = Number(v); if (!Number.isFinite(n) || n < 0) bad(`${name} must be a time (epoch ms)`); return Math.floor(n) }

/**
 * Typed questions (plan v4 §I): fixed SQL, bound values, the caller's scope always applied, rows capped. The AI picks a
 * tool and its arguments; it never writes SQL.
 */
export const tools = {
  count_items(db: DatabaseSync, scope: Scope, a: { from?: number; to?: number; by?: 'source' | 'day' }): Array<{ key: string; n: number }> {
    const s = scopeSql(scope); const from = a.from === undefined ? 0 : ms(a.from, 'from'); const to = a.to === undefined ? 8.64e15 : ms(a.to, 'to')
    const key = a.by === 'day' ? "strftime('%Y-%m-%d', i.first_seen_at / 1000, 'unixepoch')" : 'i.source_id'
    return db.prepare(`SELECT ${key} AS key, COUNT(*) AS n FROM items i WHERE ${s.sql} AND i.first_seen_at >= ? AND i.first_seen_at < ? GROUP BY key ORDER BY n DESC LIMIT ${CAP}`).all(...s.args, from, to) as Array<{ key: string; n: number }>
  },
  list_new(db: DatabaseSync, scope: Scope, a: { since: number; limit?: number }): Array<{ id: number; source: string; title: string; url: string; first_seen_at: number; importance: number }> {
    const s = scopeSql(scope)
    return db.prepare(`SELECT i.id, i.source_id AS source, i.title, i.canonical_url AS url, i.first_seen_at, i.importance FROM items i WHERE ${s.sql} AND i.first_seen_at >= ? AND i.state != 'archive' ORDER BY i.importance DESC, i.first_seen_at DESC LIMIT ?`).all(...s.args, ms(a.since, 'since'), Math.min(CAP, a.limit ?? 50)) as never
  },
  what_changed(db: DatabaseSync, scope: Scope, a: { itemId: number }): { versions: unknown[]; observations: unknown[] } | null {
    const s = scopeSql(scope)
    const ok = db.prepare(`SELECT 1 FROM items i WHERE i.id = ? AND ${s.sql}`).get(Number(a.itemId), ...s.args)
    if (!ok) return null // outside the caller's scope: as if it did not exist
    return { versions: db.prepare('SELECT v, fetched_at, title, snippet FROM item_versions WHERE item_id = ? ORDER BY v LIMIT 100').all(Number(a.itemId)), observations: db.prepare('SELECT at, rank, metric_label, metric_value FROM observations WHERE item_id = ? ORDER BY at LIMIT 500').all(Number(a.itemId)) }
  },
  top_movers(db: DatabaseSync, scope: Scope, a: { since: number; limit?: number }): Array<{ id: number; title: string; source: string; first: number; last: number; jump: number }> {
    const s = scopeSql(scope)
    return db.prepare(`SELECT i.id, i.title, i.source_id AS source, MIN(o.metric_num) AS first, MAX(o.metric_num) AS last, MAX(o.metric_num) - MIN(o.metric_num) AS jump FROM observations o JOIN items i ON i.id = o.item_id WHERE ${s.sql} AND o.at >= ? AND o.metric_num IS NOT NULL GROUP BY i.id HAVING COUNT(*) > 1 ORDER BY jump DESC LIMIT ?`).all(...s.args, ms(a.since, 'since'), Math.min(CAP, a.limit ?? 20)) as never
  },
  story_timeline(db: DatabaseSync, scope: Scope, a: { storyId: number }): Array<{ source: string; title: string; url: string; first_seen_at: number; published_at: number | null }> {
    const s = scopeSql(scope)
    return db.prepare(`SELECT i.source_id AS source, i.title, i.canonical_url AS url, i.first_seen_at, i.published_at FROM items i WHERE i.story_id = ? AND ${s.sql} ORDER BY i.first_seen_at LIMIT ${CAP}`).all(Number(a.storyId), ...s.args) as never
  },
  source_health(db: DatabaseSync, scope: Scope, a: { since?: number }): Array<{ source: string; runs: number; ok: number; failed: number; last_at: number; last_new: number | null }> {
    const s = scopeSql(scope, 'r.source_id')
    return db.prepare(`SELECT r.source_id AS source, COUNT(*) AS runs, SUM(r.outcome = 'ok') AS ok, SUM(r.outcome IN ('error','blocked')) AS failed, MAX(r.at) AS last_at, (SELECT MAX(i.first_seen_at) FROM items i WHERE i.source_id = r.source_id) AS last_new FROM runs r WHERE ${s.sql} AND r.at >= ? GROUP BY r.source_id ORDER BY failed DESC, runs DESC LIMIT ${CAP}`).all(...s.args, a.since === undefined ? 0 : ms(a.since, 'since')) as never
  },
  compare_periods(db: DatabaseSync, scope: Scope, a: { aFrom: number; aTo: number; bFrom: number; bTo: number }): { a: number; b: number; change: number } {
    const s = scopeSql(scope)
    const n = (f: number, t: number): number => (db.prepare(`SELECT COUNT(*) AS n FROM items i WHERE ${s.sql} AND i.first_seen_at >= ? AND i.first_seen_at < ?`).get(...s.args, f, t) as { n: number }).n
    const x = n(ms(a.aFrom, 'aFrom'), ms(a.aTo, 'aTo')); const y = n(ms(a.bFrom, 'bFrom'), ms(a.bTo, 'bTo'))
    return { a: x, b: y, change: x - y }
  },
  /** The state on a past day: what had been seen by then, each with the version it had then. */
  as_of(db: DatabaseSync, scope: Scope, a: { at: number; limit?: number }): Array<{ id: number; source: string; title: string; v: number }> {
    const s = scopeSql(scope)
    return db.prepare(`SELECT i.id, i.source_id AS source, v.title, v.v FROM items i JOIN item_versions v ON v.item_id = i.id AND v.v = (SELECT MAX(v2.v) FROM item_versions v2 WHERE v2.item_id = i.id AND v2.fetched_at <= ?) WHERE ${s.sql} AND i.first_seen_at <= ? ORDER BY i.importance DESC LIMIT ?`).all(ms(a.at, 'at'), ...s.args, ms(a.at, 'at'), Math.min(CAP, a.limit ?? 50)) as never
  }
} as const

export type ToolName = keyof typeof tools
