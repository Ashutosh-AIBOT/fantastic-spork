import type { NaukriApplyEntry, NaukriJobView, NaukriRunLog, NaukriStats } from '../../../../../shared/ipc-contract'
import { scoreJob, type IndexedJob, type MatchProfile } from '../../shared-jobportal'

export const dayStart = (t: number): number => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }

/** A saved job as the screens show it: scored for the person's profile, with when they applied (if they did). */
export function jobView(j: IndexedJob, p: MatchProfile | null, applied: Record<string, string>): NaukriJobView {
  const m = p ? scoreJob(j, p) : { score: 0, reasons: [] }
  return { key: j.key, title: j.title, company: j.company, location: j.location, remote: j.remote, experience: j.experience ?? null, skills: j.skills ?? [], url: j.url,
    postedText: j.postedText ?? null, salaryText: j.salaryText, snippet: j.snippet, firstSeen: j.firstSeen, lastSeen: j.lastSeen, score: m.score, reasons: m.reasons, appliedAt: applied[j.key] ?? null }
}

/** The dashboard numbers: found today and in total, applied today and in total. */
export function statsOf(runs: readonly NaukriRunLog[], applied: Record<string, string>, scrapedTotal: number, now: number): NaukriStats {
  const from = dayStart(now); const times = Object.values(applied)
  return { scrapedToday: runs.filter((r) => Date.parse(r.at) >= from).reduce((n, r) => n + r.fresh, 0), scrapedTotal, appliedToday: times.filter((t) => Date.parse(t) >= from).length, appliedTotal: times.length }
}

/** Applications sent today and in the last hour, from the apply log (only real sends count). */
export function applyCounts(log: readonly NaukriApplyEntry[], now: number): { today: number; lastHour: number } {
  const sent = log.filter((e) => e.state === 'applied')
  return { today: sent.filter((e) => Date.parse(e.at) >= dayStart(now)).length, lastHour: sent.filter((e) => now - Date.parse(e.at) < 3600_000).length }
}
