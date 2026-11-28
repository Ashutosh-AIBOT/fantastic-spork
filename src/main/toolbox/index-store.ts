import { DatabaseSync } from 'node:sqlite'

/** A safe FTS5 query: each word quoted and prefix-matched, OR-ed; no operator from the text ever reaches FTS (same rule as the knowledge store). */
const ftsQuery = (text: string): string | null => { const w = [...new Set(text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((x) => x.length > 1))].slice(0, 12); return w.length ? w.map((x) => `"${x}"*`).join(' OR ') : null }

export interface Indexed { id: string; name: string; description: string; category: string }
export interface SearchOpts<T> { category?: string; limit?: number; filter?: (e: T) => boolean }

/** A small keyword index over a catalog: SQLite FTS5 in memory, BM25 with the name weighted ×3, the safe query builder of the knowledge store. */
export interface PageOpts<T> { category?: string; filter?: (e: T) => boolean; offset?: number; limit?: number }
export function createIndex<T extends Indexed>(entries: readonly T[]): { size: number; search: (q: string, o?: SearchOpts<T>) => Array<T & { score: number }>; page: (q: string, o?: PageOpts<T>) => { total: number; rows: Array<T & { score: number }>; categories: Array<{ name: string; count: number }> } } {
  const db = new DatabaseSync(':memory:'); db.exec('CREATE VIRTUAL TABLE t USING fts5(name, description, category UNINDEXED, tokenize = "unicode61")')
  const ins = db.prepare('INSERT INTO t(rowid, name, description, category) VALUES (?, ?, ?, ?)')
  entries.forEach((e, i) => ins.run(i + 1, e.name, `${e.description} ${e.category}`, e.category))
  const matches = (q: string, o: PageOpts<T>): Array<T & { score: number }> => {
    const want = o.category?.toLowerCase(); const ok = (e: T): boolean => (!want || e.category.toLowerCase() === want) && (!o.filter || o.filter(e))
    const m = ftsQuery(q)
    if (!m) return entries.filter(ok).map((e) => ({ ...e, score: 0 }))
    const rows = db.prepare('SELECT rowid, bm25(t, 3.0, 1.0) AS r FROM t WHERE t MATCH ? ORDER BY r').all(m) as Array<{ rowid: number; r: number }>
    return rows.map((x) => ({ e: entries[x.rowid - 1]!, score: -x.r })).filter((x) => ok(x.e)).map((x) => ({ ...x.e, score: x.score }))
  }
  return {
    size: entries.length,
    /** One page of the whole result (no cap at 400), the total, and every category with its count among the matches (the category choice itself is left out of its own counts). */
    page(q, o = {}) {
      const all = matches(q, o); const offset = Math.max(0, o.offset ?? 0); const limit = Math.max(1, Math.min(o.limit ?? 40, 100))
      const counts = new Map<string, number>(); for (const e of matches(q, { ...o, category: undefined })) counts.set(e.category, (counts.get(e.category) ?? 0) + 1)
      return { total: all.length, rows: all.slice(offset, offset + limit), categories: [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name)) }
    },
    search(q, o = {}) {
      const limit = Math.max(1, Math.min(o.limit ?? 10, 50)); const want = o.category?.toLowerCase()
      const ok = (e: T): boolean => (!want || e.category.toLowerCase() === want) && (!o.filter || o.filter(e))
      const m = ftsQuery(q)
      if (!m) return entries.filter(ok).slice(0, limit).map((e) => ({ ...e, score: 0 }))
      const rows = db.prepare('SELECT rowid, bm25(t, 3.0, 1.0) AS r FROM t WHERE t MATCH ? ORDER BY r LIMIT 400').all(m) as Array<{ rowid: number; r: number }>
      return rows.map((x) => ({ e: entries[x.rowid - 1]!, score: -x.r })).filter((x) => ok(x.e)).slice(0, limit).map((x) => ({ ...x.e, score: x.score }))
    }
  }
}
