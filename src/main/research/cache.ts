import { createHash } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { AnswerMode } from '../../shared/answer-modes'

export const CACHE_TTL_MS = 24 * 3_600_000
/** The same question asked again in the same mode: lower case, collapsed spaces, no punctuation, then a hash. */
export function cacheKey(question: string, mode: AnswerMode): string {
  const norm = question.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()
  return createHash('sha1').update(`${mode}|${norm}`).digest('hex')
}
/** Answers kept for 24 hours so a repeated question costs nothing. */
export function createCache(db: DatabaseSync, now: () => number = Date.now): { lookup: (q: string, mode: AnswerMode) => string | null; store: (q: string, mode: AnswerMode, value: string) => void } {
  db.exec('CREATE TABLE IF NOT EXISTS research_cache (key TEXT PRIMARY KEY, at INTEGER NOT NULL, value TEXT NOT NULL)')
  return {
    lookup(q, mode) { const r = db.prepare('SELECT at, value FROM research_cache WHERE key = ?').get(cacheKey(q, mode)) as { at: number; value: string } | undefined; return r && now() - r.at <= CACHE_TTL_MS ? r.value : null },
    store(q, mode, value) { db.prepare('INSERT OR REPLACE INTO research_cache (key, at, value) VALUES (?, ?, ?)').run(cacheKey(q, mode), now(), value) }
  }
}
