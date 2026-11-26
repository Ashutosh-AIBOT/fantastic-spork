import type { ActivityPathSegment } from './card-activity'

/** When a schedule runs. Times are local "HH:MM"; `day` is 0 = Sunday … 6 = Saturday. */
export type Cadence =
  | { type: 'daily'; time: string }
  | { type: 'weekly'; day: number; time: string }
  | { type: 'once'; at: string }

/** A schedule or check the person set on one card ("Schedules & checks" → User). Stored per card id. */
export interface UserSchedule {
  id: string
  cardId: string
  /** The card's hierarchy path when it was created, so parents can see it (never shown to siblings). */
  cardPath?: Array<Pick<ActivityPathSegment, 'level' | 'id' | 'name'>>
  title: string
  note?: string
  cadence: Cadence
  enabled: boolean
  createdAt: string
  lastFiredAt?: string | null
}

export type ScheduleOutcome = 'ok' | 'warn' | 'error' | 'never'

/** Something the app runs on its own ("Schedules & checks" → System). Read from the real jobs, never configured here. */
export interface SystemJob {
  id: 'morning-routine' | 'auto-mini' | 'weekly-full' | 'threat-intel' | 'activity-purge' | 'clock-check' | 'vault-backup'
  title: string
  /** "every day 07:00", "when a repo or risky file lands in Downloads" … */
  cadenceText: string
  /** `laptop` jobs act on this computer (shown on The Void, Profile Home and the person's Identity); `all-cards` touch every card. */
  scope: 'laptop' | 'all-cards'
  nextRun: string | null
  lastRun: string | null
  lastOutcome: ScheduleOutcome
  detail?: string
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const validTime = (t: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)

export function cadenceText(c: Cadence): string {
  if (c.type === 'daily') return `every day ${c.time}`
  if (c.type === 'weekly') return `every ${DAYS[c.day] ?? '?'} ${c.time}`
  return `once, ${c.at.replace('T', ' ').slice(0, 16)}`
}

/** The next time `c` fires strictly after `after` (local time), or null for a once-schedule already past. */
export function nextRunOf(c: Cadence, after: Date): Date | null {
  if (c.type === 'once') { const at = new Date(c.at); return at.getTime() > after.getTime() ? at : null }
  const [h, m] = c.time.split(':').map(Number) as [number, number]
  const d = new Date(after)
  d.setHours(h, m, 0, 0)
  if (c.type === 'daily') { if (d.getTime() <= after.getTime()) d.setDate(d.getDate() + 1); return d }
  d.setDate(d.getDate() + ((c.day - d.getDay() + 7) % 7))
  if (d.getTime() <= after.getTime()) d.setDate(d.getDate() + 7)
  return d
}

/** True when a run fell between the last firing (or creation) and now: the schedule should fire once now. */
export function isDue(s: Pick<UserSchedule, 'cadence' | 'enabled' | 'createdAt' | 'lastFiredAt'>, now: Date): boolean {
  if (!s.enabled) return false
  const since = new Date(s.lastFiredAt ?? s.createdAt)
  const next = nextRunOf(s.cadence, since)
  return next !== null && next.getTime() <= now.getTime()
}

/** Rejects a schedule the runner could not honour (bad time, bad day, past once-date, empty title). */
export function validateSchedule(input: { title: string; cadence: Cadence }, now = new Date()): string | null {
  if (!input.title.trim()) return 'Give the schedule a name.'
  const c = input.cadence
  if (c.type !== 'once' && !validTime(c.time)) return 'Time must be HH:MM (24 h).'
  if (c.type === 'weekly' && !(Number.isInteger(c.day) && c.day >= 0 && c.day <= 6)) return 'Pick a day of the week.'
  if (c.type === 'once' && !(new Date(c.at).getTime() > now.getTime())) return 'The date must be in the future.'
  return null
}
