import { existsSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'

/**
 * Removes the scrapers' stored history of days that are safely on GitHub. The only write the app makes to the scrapers' database: it deletes `history/…` keys and
 * nothing else (items, runs and state are never touched), in one transaction, and waits up to 5 seconds when the scrapers are writing at the same moment.
 */
export function removeScraperHistory(file: string, keys: readonly string[]): number {
  if (!existsSync(file) || !keys.length) return 0
  const db = new DatabaseSync(file); let n = 0
  try {
    db.exec('PRAGMA busy_timeout = 5000'); db.exec('BEGIN')
    const del = db.prepare("DELETE FROM kv WHERE key = ? AND key LIKE 'history/%'")
    for (const k of keys) n += Number(del.run(k).changes)
    db.exec('COMMIT')
  } catch (e) { try { db.exec('ROLLBACK') } catch { /* closed */ } throw e } finally { db.close() }
  return n
}
