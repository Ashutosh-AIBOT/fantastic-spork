import { DatabaseSync } from 'node:sqlite'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { familyOf, type FamilyId } from '../../shared/scraper-control'
import { localDay } from '../../shared/report-centre'

export interface FamilyStats { id: FamilyId; sites: number; ran: number; itemsToday: number; newToday: number; failedToday: number; lastAt: number | null }
interface Run { at: number; items?: number; newItems?: number; outcome?: string }

/** Reads the scrapers' database (read-only): every site id that has a state, and the run records, grouped by family. */
export function readSites(userData: string, kindOf: (id: string) => 'job' | 'source' | undefined, now = Date.now()): { ids: string[]; stats: FamilyStats[] } {
  const file = join(userData, 'website-scrapers.db')
  const ids: string[] = []; const stats = new Map<FamilyId, FamilyStats>()
  const st = (f: FamilyId): FamilyStats => { let s = stats.get(f); if (!s) { s = { id: f, sites: 0, ran: 0, itemsToday: 0, newToday: 0, failedToday: 0, lastAt: null }; stats.set(f, s) } return s }
  if (!existsSync(file)) return { ids, stats: [] }
  const db = new DatabaseSync(file, { readOnly: true })
  try {
    for (const r of db.prepare("SELECT key FROM kv WHERE key LIKE 'state/%'").all() as Array<{ key: string }>) { const id = r.key.slice(6).replace(/\.json$/, ''); ids.push(id); st(familyOf(id, kindOf(id))).sites++ }
    const today = localDay(now)
    for (const r of db.prepare("SELECT key, value FROM kv WHERE key LIKE 'runs/%'").all() as Array<{ key: string; value: string }>) {
      const id = r.key.slice(5).replace(/\.json$/, ''); const s = st(familyOf(id, kindOf(id)))
      let runs: Run[] = []; try { runs = JSON.parse(r.value) as Run[] } catch { continue }
      if (!Array.isArray(runs) || !runs.length) continue
      s.ran++
      for (const x of runs) {
        if (typeof x.at !== 'number') continue
        s.lastAt = Math.max(s.lastAt ?? 0, x.at)
        if (localDay(x.at) === today) { s.itemsToday += x.items ?? 0; s.newToday += x.newItems ?? 0; if (x.outcome && x.outcome !== 'ok') s.failedToday++ }
      }
    }
  } finally { db.close() }
  return { ids, stats: [...stats.values()] }
}
