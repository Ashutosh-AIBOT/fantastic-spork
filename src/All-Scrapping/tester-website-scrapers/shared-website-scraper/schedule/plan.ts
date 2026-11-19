import type { SiteRecord } from '../types'

export type Schedule = SiteRecord['schedule']

/** A stable number in [0, 1) for a site id, so every site keeps its own place in the day. */
export function fraction(id: string): number {
  let h = 2166136261
  for (const c of id) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) }
  return (h >>> 0) / 4294967296
}

const runsPerDay = (s: Schedule): number => Math.min(24, Math.max(1, Math.round(s.timesPerDay)))
const spanMs = (s: Schedule): number => Math.max(1, s.windowEndHour - s.windowStartHour) * 3_600_000

/** The times (ms since epoch) a site is due on the local day of `day`: evenly spread over the window, shifted by a stable per-site offset. */
export function runTimes(siteId: string, s: Schedule, day: Date): number[] {
  const n = runsPerDay(s)
  const start = new Date(day)
  start.setHours(s.windowStartHour, 0, 0, 0)
  const slot = spanMs(s) / n
  const offset = fraction(siteId) * slot * 0.8
  return Array.from({ length: n }, (_, i) => start.getTime() + Math.floor(i * slot + offset))
}

/** The next time a site is due after `now` (looks today, tomorrow and the day after). */
export function nextRunAfter(siteId: string, s: Schedule, now: number): number {
  for (let d = 0; d < 3; d++) {
    const day = new Date(now + d * 86_400_000)
    const hit = runTimes(siteId, s, day).find((t) => t > now)
    if (hit !== undefined) return hit
  }
  return now + spanMs(s) / runsPerDay(s)
}

/** At app start only a site that has run before and is overdue by more than one interval catches up; a never-run site just waits for its slot (no burst of thousands of fetches). */
export function isOverdue(lastRunAt: number | null, s: Schedule, now: number): boolean {
  if (lastRunAt === null) return false
  return now - lastRunAt > (spanMs(s) / runsPerDay(s)) * 2
}
