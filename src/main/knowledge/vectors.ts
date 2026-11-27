import type { DatabaseSync } from 'node:sqlite'
import type { Scope } from './query'

/**
 * Vectors for meaning-based search (plan v4 §G). Each kept item (importance ≥ 30) gets one 512-d vector of its title
 * + text, stored as int8 (512 bytes) with the model name and the item version it was made from, so a changed page or a
 * new model is re-embedded. Search is an exact int8 dot product over the newest candidates in scope; big scopes
 * (> 50k vectors) are where sqlite-vec would come in (K-11).
 */
export const VECTOR_MIGRATION = `
  CREATE TABLE IF NOT EXISTS vectors (item_id INTEGER PRIMARY KEY, model TEXT NOT NULL, dim INTEGER NOT NULL, v INTEGER NOT NULL, q BLOB NOT NULL, at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS vectors_model ON vectors(model);
`

/** L2-normalised, then each value × 127 rounded into a signed byte. */
export function quantize(v: Float32Array): Int8Array {
  let n = 0; for (const x of v) n += x * x
  const inv = n > 0 ? 1 / Math.sqrt(n) : 0
  const q = new Int8Array(v.length)
  for (let i = 0; i < v.length; i += 1) q[i] = Math.max(-127, Math.min(127, Math.round(v[i]! * inv * 127)))
  return q
}

export function dot(a: Int8Array, b: Int8Array): number {
  let s = 0; const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i += 1) s += a[i]! * b[i]!
  return s / (127 * 127)
}

/** Items that need a vector (new, changed, or made with another model), most important and newest first. */
export function needingVectors(db: DatabaseSync, model: string, limit: number): Array<{ id: number; text: string; v: number }> {
  return db.prepare(`SELECT i.id, i.title || '. ' || i.snippet AS text, i.versions AS v FROM items i LEFT JOIN vectors x ON x.item_id = i.id WHERE i.state = 'keep' AND i.importance >= 30 AND (x.item_id IS NULL OR x.model != ? OR x.v != i.versions) ORDER BY i.importance DESC, i.first_seen_at DESC LIMIT ?`).all(model, limit) as Array<{ id: number; text: string; v: number }>
}

export function saveVectors(db: DatabaseSync, model: string, rows: ReadonlyArray<{ id: number; v: number; vec: Float32Array }>, at: number): void {
  const st = db.prepare('INSERT INTO vectors (item_id, model, dim, v, q, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(item_id) DO UPDATE SET model = excluded.model, dim = excluded.dim, v = excluded.v, q = excluded.q, at = excluded.at')
  db.exec('BEGIN')
  try { for (const r of rows) { const q = quantize(r.vec); st.run(r.id, model, q.length, r.v, Buffer.from(q.buffer, q.byteOffset, q.byteLength), at) } db.exec('COMMIT') } catch (e) { db.exec('ROLLBACK'); throw e }
}

/** The ids nearest to the query vector inside the scope (exact scan over the newest `scan` candidates). */
export function nearest(db: DatabaseSync, scope: Scope, query: Int8Array, model: string, k = 100, scan = 20_000, window?: { col: string; from?: number; to?: number }): Array<{ id: number; sim: number }> {
  const sc = scope === null ? { sql: '1', args: [] as string[] } : { sql: 'i.source_id IN (SELECT value FROM json_each(?))', args: [JSON.stringify(scope)] }
  const w = window ? `${window.from !== undefined ? ` AND ${window.col} >= ${Math.floor(window.from)}` : ''}${window.to !== undefined ? ` AND ${window.col} < ${Math.floor(window.to)}` : ''}` : ''
  const rows = db.prepare(`SELECT x.item_id AS id, x.q AS q FROM vectors x JOIN items i ON i.id = x.item_id WHERE x.model = ? AND ${sc.sql} AND i.state != 'archive'${w} ORDER BY i.first_seen_at DESC LIMIT ?`).all(model, ...sc.args, scan) as Array<{ id: number; q: Uint8Array }>
  const out: Array<{ id: number; sim: number }> = []
  for (const r of rows) {
    const v = new Int8Array(r.q.buffer, r.q.byteOffset, r.q.byteLength)
    out.push({ id: r.id, sim: dot(query, v) })
  }
  return out.sort((a, b) => b.sim - a.sim).slice(0, k)
}

export function vectorCount(db: DatabaseSync, model: string): number {
  return Number((db.prepare('SELECT COUNT(*) n FROM vectors WHERE model = ?').get(model) as { n: number }).n)
}
