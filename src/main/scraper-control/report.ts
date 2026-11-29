import { DatabaseSync } from 'node:sqlite'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { localDay } from '../../shared/report-centre'
import { judgeJob } from '../../shared/job-filter'
import type { FeedItem } from '../../shared/report-feed'
import type { JobPrefs, JobsDay, JobsReport } from '../../shared/scraper-control'

interface Run { at?: number; items?: number; newItems?: number; durationMs?: number; outcome?: string }

/** How much the job scrapers read each day (7 days), how long they take, how many sites exist but never ran, and how many of each day's new jobs match the person's choices. Read-only. */
export function jobsReport(userData: string, isJobSite: (id: string) => boolean, registryJobIds: readonly string[], jobs: readonly FeedItem[], prefs: JobPrefs): JobsReport {
  const file = join(userData, 'website-scrapers.db')
  const byDay = new Map<string, { runs: number; sites: Set<string>; read: number; fresh: number; failed: number; ms: number; first: number; last: number }>()
  const ran = new Set<string>(); const withState = new Set<string>()
  if (existsSync(file)) {
    const db = new DatabaseSync(file, { readOnly: true })
    try {
      for (const r of db.prepare("SELECT key FROM kv WHERE key LIKE 'state/%'").all() as Array<{ key: string }>) withState.add(r.key.slice(6).replace(/\.json$/, ''))
      for (const r of db.prepare("SELECT key, value FROM kv WHERE key LIKE 'runs/%'").all() as Array<{ key: string; value: string }>) {
        const id = r.key.slice(5).replace(/\.json$/, ''); if (!isJobSite(id)) continue
        let runs: Run[] = []; try { runs = JSON.parse(r.value) as Run[] } catch { continue }
        if (!Array.isArray(runs) || !runs.length) continue
        ran.add(id)
        for (const x of runs) {
          if (typeof x.at !== 'number') continue
          const d = localDay(x.at); const b = byDay.get(d) ?? { runs: 0, sites: new Set<string>(), read: 0, fresh: 0, failed: 0, ms: 0, first: x.at, last: x.at }
          b.runs++; b.sites.add(id); b.read += x.items ?? 0; b.fresh += x.newItems ?? 0; b.ms += x.durationMs ?? 0; if (x.outcome && x.outcome !== 'ok') b.failed++
          b.first = Math.min(b.first, x.at); b.last = Math.max(b.last, x.at); byDay.set(d, b)
        }
      }
    } finally { db.close() }
  }
  const match = new Map<string, number>()
  for (const j of jobs) { const d = localDay(j.seenAt); if (judgeJob(j, prefs).keep) match.set(d, (match.get(d) ?? 0) + 1) }
  const days = [...byDay.entries()].sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 7).map(([day, b]): JobsDay => ({ day, runs: b.runs, sites: b.sites.size, read: b.read, fresh: b.fresh, failed: b.failed, avgSec: Math.round((b.ms / Math.max(1, b.runs) / 1000) * 10) / 10, matching: match.get(day) ?? 0 }))
  const span = [...byDay.values()].reduce((m, b) => Math.max(m, b.last - b.first), 0)
  return { sitesRan: ran.size, registrySites: registryJobIds.length, neverRun: registryJobIds.filter((id) => !withState.has(id)).length, distinctJobs: jobs.length, days, longestPassMin: Math.round(span / 60_000) }
}
