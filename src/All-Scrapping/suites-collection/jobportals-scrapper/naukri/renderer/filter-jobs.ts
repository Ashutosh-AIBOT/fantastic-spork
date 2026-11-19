import type { NaukriJobView } from '../../../../../shared/contracts/ipc/naukri-api'

export type Fresh = 'any' | 'now' | 'hours' | 'today'
export interface JobFilter { q: string; minScore: number; fresh: Fresh; remote: boolean; sort: 'newest' | 'best' }
export const DEFAULT_FILTER: JobFilter = { q: '', minScore: 0, fresh: 'any', remote: false, sort: 'best' }

/** How fresh Naukri says a job is: "Just now" > "Few hours ago" > "Today" > older. */
const RANK = (t: string | null): number => { const x = (t ?? '').toLowerCase(); return x === 'just now' ? 3 : /hour/.test(x) ? 2 : x === 'today' ? 1 : 0 }
const NEED: Record<Fresh, number> = { any: 0, now: 3, hours: 2, today: 1 }

/** The jobs that pass the filter, in the chosen order (newest = first seen last, then freshest label; best = highest score). */
export function filterJobs(jobs: readonly NaukriJobView[], f: JobFilter): NaukriJobView[] {
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean)
  const kept = jobs.filter((j) => {
    const hay = `${j.title} ${j.company} ${j.location} ${j.skills.join(' ')}`.toLowerCase()
    return words.every((w) => hay.includes(w)) && j.score >= f.minScore && RANK(j.postedText) >= NEED[f.fresh] && (!f.remote || j.remote)
  })
  return kept.sort((a, b) => (f.sort === 'best' ? b.score - a.score : RANK(b.postedText) - RANK(a.postedText) || b.firstSeen.localeCompare(a.firstSeen)))
}
