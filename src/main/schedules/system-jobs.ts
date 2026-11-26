import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { MorningRoutineReport } from '../../shared/laptop-routine'
import type { ScheduleOutcome, SystemJob } from '../../shared/schedules'
import { nextRunOf } from '../../shared/schedules'

const DAY = 24 * 60 * 60 * 1000
const iso = (ms: number | null | undefined): string | null => (typeof ms === 'number' && Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null)

/** Where each job leaves its last result. Injected so tests read fixtures, the app reads the real files and state. */
export interface SystemJobSources {
  now: () => Date
  morningReport: () => MorningRoutineReport | null
  lastAutoScan: () => { at: number; mode: string; counts: { critical: number; high: number } } | null
  lastFullAt: () => number | null
  intelAgeDays: () => number | null
  activity: () => { purge: { at: number; ok: boolean } | null; clock: { checkedAt: number; skewMs: number | null } | null }
}

const outcomeOfCounts = (c: { critical: number; high: number } | undefined): ScheduleOutcome => (!c ? 'never' : c.critical + c.high > 0 ? 'warn' : 'ok')

/** Every job the app runs on its own, read from its real last result (P13 "Schedules & checks" → System). */
export function listSystemJobs(src: SystemJobSources): SystemJob[] {
  const now = src.now()
  const morning = src.morningReport()
  const auto = src.lastAutoScan()
  const lastFull = src.lastFullAt()
  const intelAge = src.intelAgeDays()
  const act = src.activity()
  const sunday3 = nextRunOf({ type: 'weekly', day: 0, time: '03:00' }, now)
  const fullDue = lastFull === null || now.getTime() - lastFull >= 7 * DAY
  const intelLast = intelAge === null ? null : now.getTime() - intelAge * DAY
  return [
    {
      id: 'morning-routine', title: 'Morning routine (sync, Mini scan, cleanup plan, report)', cadenceText: 'every day 07:00, or at the next start if missed', scope: 'laptop',
      nextRun: iso(nextRunOf({ type: 'daily', time: '07:00' }, now)?.getTime()), lastRun: morning?.finishedAt ?? null,
      lastOutcome: !morning ? 'never' : morning.verdict ? (morning.verdict.allGood ? 'ok' : 'warn') : morning.requiresUserApproval ? 'warn' : 'ok',
      detail: morning?.verdict?.headline
    },
    {
      id: 'vault-backup', title: 'Encrypted backup (Data Vault)', cadenceText: 'every morning with the routine, when a backup place is set', scope: 'laptop',
      nextRun: morning?.vaultBackup?.ran ? iso(nextRunOf({ type: 'daily', time: '07:00' }, now)?.getTime()) : null,
      lastRun: morning?.vaultBackup?.ran ? morning.finishedAt : null,
      lastOutcome: !morning?.vaultBackup?.ran ? 'never' : morning.vaultBackup.ok ? 'ok' : 'error', detail: morning?.vaultBackup?.note
    },
    {
      id: 'auto-mini', title: 'Mini scan of new downloads and new repos', cadenceText: 'when a repo or a risky file lands in Downloads or Creator-Workshop', scope: 'laptop',
      nextRun: null, lastRun: auto?.mode === 'mini' ? iso(auto.at) : null, lastOutcome: auto?.mode === 'mini' ? outcomeOfCounts(auto.counts) : 'never'
    },
    {
      id: 'weekly-full', title: 'Full laptop scan (coverage + confidence)', cadenceText: 'every Sunday 03:00; if missed, at the next chance on AC power', scope: 'laptop',
      nextRun: fullDue ? now.toISOString() : iso(sunday3?.getTime()), lastRun: iso(lastFull),
      lastOutcome: lastFull === null ? 'never' : auto?.mode === 'full' ? outcomeOfCounts(auto.counts) : 'ok', detail: fullDue ? 'due now' : undefined
    },
    {
      id: 'threat-intel', title: 'Threat intel refresh (ThreatFox, URLhaus, Feodo)', cadenceText: 'every day', scope: 'laptop',
      nextRun: iso(intelLast === null ? now.getTime() : intelLast + DAY), lastRun: iso(intelLast),
      lastOutcome: intelAge === null ? 'never' : intelAge > 3 ? 'warn' : 'ok', detail: intelAge !== null && intelAge > 3 ? `${Math.floor(intelAge)} days old` : undefined
    },
    {
      id: 'activity-purge', title: 'Delete card logs older than 30 days', cadenceText: 'at start and every day', scope: 'all-cards',
      nextRun: iso(act.purge ? act.purge.at + DAY : null), lastRun: iso(act.purge?.at), lastOutcome: !act.purge ? 'never' : act.purge.ok ? 'ok' : 'error'
    },
    {
      id: 'clock-check', title: 'Check the clock against network time', cadenceText: 'at start and every hour', scope: 'all-cards',
      nextRun: iso(act.clock ? act.clock.checkedAt + 60 * 60 * 1000 : null), lastRun: iso(act.clock?.checkedAt),
      lastOutcome: !act.clock ? 'never' : act.clock.skewMs === null ? 'warn' : Math.abs(act.clock.skewMs) > 2000 ? 'warn' : 'ok',
      detail: act.clock ? (act.clock.skewMs === null ? 'time not verified (offline)' : `off by ${(act.clock.skewMs / 1000).toFixed(1)} s`) : undefined
    }
  ]
}

/** The real sources: the morning report, the auto-scan record, the full-scan marker, intel age and the activity timers. */
export function realJobSources(deps: Pick<SystemJobSources, 'morningReport' | 'lastFullAt' | 'intelAgeDays' | 'activity'>): SystemJobSources {
  const autoPath = join(homedir(), '.cosmic-security', 'state', 'last-auto-scan.json')
  return {
    now: () => new Date(),
    lastAutoScan: () => { try { return existsSync(autoPath) ? JSON.parse(readFileSync(autoPath, 'utf8')) : null } catch { return null } },
    ...deps
  }
}
