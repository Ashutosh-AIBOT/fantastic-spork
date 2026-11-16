import { DASHBOARD_SCHEDULE_INTERVALS } from './contracts/dashboard'

/** The fields of a source that decide how often it is scraped. */
export interface IntervalSource {
  scheduleIntervalMinutes?: number | null
  /** True when a person (or the agent) chose the interval on purpose. */
  scheduleIntervalExplicit?: boolean
  engineMode?: string | null
  engine?: string | null
  platform?: string | null
}

/** Default polling when nothing was chosen: direct API 20 s, Teams/WhatsApp browser 30 s, other browser 15 min. */
export function defaultIntervalMinutes(source: IntervalSource): number {
  const direct = (source.engineMode ?? 'direct_api') === 'direct_api'
  const multi = source.platform === 'teams' || source.platform === 'whatsapp'
  return direct ? 0.333 : multi ? 0.5 : 15
}

/**
 * How often a source REALLY polls. A chosen interval (explicit) is honoured exactly. Older data has no
 * "explicit" mark, and there a stored 15 minutes only ever meant "the default", so it keeps running at
 * the engine default (20 s / 30 s), as before.
 */
export function effectiveIntervalMinutes(source: IntervalSource): number {
  const fallback = defaultIntervalMinutes(source)
  const stored = Number(source.scheduleIntervalMinutes)
  if (!Number.isFinite(stored) || stored <= 0) return fallback
  if (source.scheduleIntervalExplicit === true) return stored
  const direct = (source.engineMode ?? 'direct_api') === 'direct_api'
  const multi = source.platform === 'teams' || source.platform === 'whatsapp'
  return stored === 15 && (direct || multi) ? fallback : stored
}

export const ALLOWED_INTERVALS_MINUTES: readonly number[] = DASHBOARD_SCHEDULE_INTERVALS

/** The offered interval closest to a request (for "every 7m" style asks), or null when nothing is near. */
export function nearestAllowedInterval(minutes: number): number | null {
  if (!Number.isFinite(minutes) || minutes <= 0) return null
  return ALLOWED_INTERVALS_MINUTES.reduce((best, v) => (Math.abs(v - minutes) < Math.abs(best - minutes) ? v : best))
}

/** Human text for an interval: "20 seconds", "1 minute", "15 minutes", "1 hour". */
export function describeInterval(minutes: number): string {
  if (minutes < 1) {
    const s = Math.round(minutes * 60)
    return `${s} second${s === 1 ? '' : 's'}`
  }
  if (minutes >= 60 && minutes % 60 === 0) return `${minutes / 60} hour${minutes === 60 ? '' : 's'}`
  const m = Math.round(minutes * 10) / 10
  return `${m} minute${m === 1 ? '' : 's'}`
}

/** The offered interval a request means (within 2%), or null. "every 20s" arrives as 0.3333 and snaps to 0.333. */
export function snapToAllowedInterval(minutes: number): number | null {
  if (!Number.isFinite(minutes) || minutes <= 0) return null
  return ALLOWED_INTERVALS_MINUTES.find((v) => Math.abs(v - minutes) / v <= 0.02) ?? null
}
