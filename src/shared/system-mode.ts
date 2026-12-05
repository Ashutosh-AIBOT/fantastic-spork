import type { CardLevelId } from './card-levels'

export type SystemTaskRole = 'earth-identity' | 'profile-home' | 'workspace-card' | 'cosmic-level'
export type SystemTaskStatus = 'pending' | 'deferred' | 'done' | 'failed'

export interface LevelScheduleTemplate {
  id: string
  title: string
  cadence: 'startup' | '2h-jitter' | 'daily'
  role: SystemTaskRole
  description: string
}

/** Smart, concise level-based schedules from L1 (The Void = none) to L12 (Project Card). */
export const LEVEL_SYSTEM_SCHEDULES: Record<CardLevelId, readonly LevelScheduleTemplate[]> = {
  L1: [],
  L2: [{ id: 'void-galaxy-census', title: 'Count galaxies & cosmic discoveries', cadence: 'daily', role: 'cosmic-level', description: 'Check active galaxies in this Void instance and log new discoveries.' }],
  L3: [{ id: 'galaxy-star-research', title: 'Scan galaxy star systems & research', cadence: 'daily', role: 'cosmic-level', description: 'Check star systems inside this galaxy and recent astrophysics research.' }],
  L4: [{ id: 'arm-sector-watch', title: 'Check spiral arm star sectors', cadence: 'daily', role: 'cosmic-level', description: 'Monitor star systems and active regions in this spiral arm.' }],
  L5: [{ id: 'solar-planets-life', title: 'Check explored planets & life status', cadence: 'daily', role: 'cosmic-level', description: 'Track how many planets in this star system are explored and habitable.' }],
  L6: [{ id: 'planet-observers-pulse', title: 'Check Earth observer & regional pulse', cadence: '2h-jitter', role: 'cosmic-level', description: 'Summarize what planetary observers are seeing across regions.' }],
  L7: [
    { id: 'world-jobs-scraper', title: 'Review WorldEScrapers job feeds', cadence: '2h-jitter', role: 'cosmic-level', description: 'Check active job scrapers and new high-signal roles.' },
    { id: 'world-news-scraper', title: 'Review WorldEScrapers news & domains', cadence: '2h-jitter', role: 'cosmic-level', description: 'Check active domain/news scrapers and running monitors.' }
  ],
  L8: [{ id: 'earth-laptop-scan', title: 'Run centralized Earthly Identity laptop scan', cadence: 'startup', role: 'earth-identity', description: 'Start first on launch/wake: scan whole laptop once and route verdict to Workspace.' }],
  L9: [{ id: 'workspace-relay', title: 'Relay Earthly scan & sync Workspace agent', cadence: 'startup', role: 'workspace-card', description: 'Receive Earthly Identity scan verdict and report via Workspace agent.' }],
  L10: [{ id: 'profile-2h-delta', title: '2h-2h30m profile-wide progress delta', cadence: '2h-jitter', role: 'profile-home', description: 'Compare connected cards since last analysis and log improvements.' }],
  L11: [
    { id: 'profile-day-schedule', title: 'Initialize today whole-day schedule', cadence: 'startup', role: 'profile-home', description: 'Build today schedule on app launch using last shutdown logs.' },
    { id: 'profile-earth-handoff', title: 'Receive Earthly scan via Workspace agent', cadence: 'startup', role: 'profile-home', description: 'Wait for Earthly Identity scan -> Workspace relay (never duplicate scan).' }
  ],
  L12: [{ id: 'project-execution-check', title: 'Check project card tasks & progress', cadence: '2h-jitter', role: 'workspace-card', description: 'Track completed milestones and unblock pending project todos.' }]
}

export interface SystemQueueTask {
  id: string
  title: string
  level: CardLevelId
  cadence?: LevelScheduleTemplate['cadence']
  role: SystemTaskRole
  cardId: string
  enabled: boolean
  status: SystemTaskStatus
  retries: number
  lastRunAt?: string
  nextRunAt?: string
  nextRetryAt?: string
  reason?: string
  response?: string
}

export interface CardProgressSnapshot {
  cardId: string
  cardLabel: string
  completedPoints: string[]
  journalDoneIds: string[]
  dayStatus?: string
  score?: number
  earthScanAt?: string
}

export interface CardDeltaSummary {
  cardId: string
  cardLabel: string
  lastAnalyzedAt: string
  completedDelta: string[]
  improvements: string[]
}

export interface HourlyDeltaEntry {
  id: string
  date: string
  fromIso: string
  toIso: string
  gapMinutes: number
  trigger: 'startup' | 'wake' | 'scheduled-2h' | 'manual'
  summaryPoints: string[]
  cardDeltas: CardDeltaSummary[]
  createdAt: string
}

export interface EarthScanState {
  status: 'idle' | 'running' | 'done' | 'deferred'
  lastScannedAt: string | null
  summary: string
  routedToWorkspace: boolean
}

export interface SystemModeState {
  active: boolean
  startedAt: string
  lastSeenAt: string | null
  resumeGapMinutes: number
  todayDate: string
  earthScan: EarthScanState
  queue: SystemQueueTask[]
  lastAnalysisAt: string | null
  nextAnalysisAt: string | null
  cardLastAnalyzed: Record<string, string>
  deltasByDate: Record<string, HourlyDeltaEntry[]>
}

/** Returns local YYYY-MM-DD string without UTC timezone drift. */
export function localDateIso(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** Formats a minute duration cleanly as `Xh Ym`. */
export function formatGapMinutes(minutes: number): string {
  const m = Math.max(0, Math.round(minutes))
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

/** Computes a jittered next run timestamp between minMin (120m) and maxMin (150m) to prevent card request bursts. */
export function nextJitteredRunIso(now = new Date(), minMin = 120, maxMin = 150, rng: () => number = Math.random): string {
  const span = Math.max(0, maxMin - minMin)
  const mins = minMin + Math.round(rng() * span)
  return new Date(now.getTime() + mins * 60_000).toISOString()
}

/** Checks whether a scheduled task or 2h-2h30m review is due at `now`. */
export function isScheduleDue(nextRunAt: string | null | undefined, now = new Date()): boolean {
  if (!nextRunAt) return true
  const ms = Date.parse(nextRunAt)
  return !Number.isFinite(ms) || now.getTime() >= ms
}

/**
 * The next time a completed task becomes due again, honoring its own cadence: only `2h-jitter` tasks reschedule
 * within the day. `daily`/`startup` tasks are fixed-time — they must run once per day, not get swept into the
 * same 2h-2h30m jitter window (which would otherwise make them re-run every ~2 hours all day).
 */
export function nextRunForCadence(cadence: LevelScheduleTemplate['cadence'] | undefined, now = new Date(), rng: () => number = Math.random): string {
  if (cadence === 'daily' || cadence === 'startup') {
    const next = new Date(now)
    next.setDate(next.getDate() + 1)
    next.setHours(0, 0, 0, 0)
    return next.toISOString()
  }
  return nextJitteredRunIso(now, 120, 150, rng)
}
