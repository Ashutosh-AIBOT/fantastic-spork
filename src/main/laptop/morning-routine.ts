import { emitMorning } from './morning-sink'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import type {
  BackupCleanupPlan,
  MalwareScanReport,
  MorningRoutineReport,
  MorningTimerStatus,
  WorkshopRepoEntry,
  WorkshopSyncResult
} from '../../shared/laptop'
import { isClamavAllowed, readMemAvailableMiB, runMalwareScan, runWithHeavyJobMutex } from '../../../security-scanner/core/runner'
import { scanWorkshopRepos } from '../../../security-scanner/sync/workshop-manifest'
import { syncWorkshopRepo } from '../../../security-scanner/sync/workshop-sync'
import { readBackupCleanupPlan } from './backup-cleanup'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { SafeDelete, safeDeleter } from '../../../security-scanner/cleanup/safe-delete'
import { runNightlyVaultBackup } from '../data-vault'
import { cardActivity } from '../card-activity'
import { cardActivityToday, withMorningV2 } from './morning-report-v2'
import type { VaultMorningSummary } from '../../shared/data-vault'
const execFileAsync = promisify(execFile)
const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const ON_CALENDAR = '*-*-* 07:00:00'

export type ExecFileLike = (
  cmd: string,
  args: string[]
) => Promise<{ ok: boolean; stdout: string; stderr: string }>

const defaultExec: ExecFileLike = async (cmd, args) => {
  try {
    const res = await execFileAsync(cmd, args, { timeout: 10_000, maxBuffer: 512_000 })
    return { ok: true, stdout: res.stdout, stderr: res.stderr }
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string; message?: string }
    return { ok: false, stdout: err.stdout ?? '', stderr: err.stderr ?? err.message ?? '' }
  }
}

export function todayDateString(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getMorningReportsDir(homeDir = homedir()): string {
  return join(homeDir, '.cosmic', 'morning-reports')
}

export function getMorningReportPath(dateStr: string, reportsDir = getMorningReportsDir()): string {
  return join(reportsDir, `${dateStr}.json`)
}

export function isMorningReportMissingForToday(
  reportsDir = getMorningReportsDir(),
  now = new Date()
): boolean {
  return !existsSync(getMorningReportPath(todayDateString(now), reportsDir))
}

export function getLatestMorningReport(reportsDir = getMorningReportsDir()): MorningRoutineReport | null {
  if (!existsSync(reportsDir)) return null
  try {
    const files = readdirSync(reportsDir)
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .sort()
      .reverse()
    for (const file of files) {
      try {
        return JSON.parse(readFileSync(join(reportsDir, file), 'utf8')) as MorningRoutineReport
      } catch { /* skip corrupt */ }
    }
  } catch { /* ignore */ }
  return null
}

export function readLastFullScanAt(reportsDir = getMorningReportsDir()): number | null {
  const marker = join(reportsDir, 'last-full-scan.json')
  if (!existsSync(marker)) return null
  try {
    const parsed = JSON.parse(readFileSync(marker, 'utf8')) as { at?: unknown }
    return typeof parsed.at === 'number' && Number.isFinite(parsed.at) ? parsed.at : null
  } catch {
    return null
  }
}

export function weeklyFullScanDue(
  reportsDir = getMorningReportsDir(),
  lastFullScanAtMs?: number | null,
  nowMs = Date.now()
): boolean {
  const last = lastFullScanAtMs !== undefined ? lastFullScanAtMs : readLastFullScanAt(reportsDir)
  if (last === null) return true
  return nowMs - last >= WEEK_MS
}

export interface MorningRoutineOptions {
  force?: boolean
  trigger?: MorningRoutineReport['trigger']
  homeDir?: string
  reportsDir?: string
  now?: () => Date
  scanReposFn?: () => Promise<WorkshopRepoEntry[]>
  syncRepoFn?: (repoName: string) => Promise<WorkshopSyncResult>
  miniScanFn?: () => Promise<MalwareScanReport>
  cleanupPlanFn?: () => Promise<BackupCleanupPlan>
  memAvailableFn?: () => number | null
  /** Empties Cosmic-trash items past their 7 days; returns how many. */
  purgeTrashFn?: () => number
  vaultBackupFn?: () => Promise<VaultMorningSummary>
  activityStatsFn?: () => MorningRoutineReport['cardActivityStats']
}

export async function runMorningRoutine(opts: MorningRoutineOptions = {}): Promise<MorningRoutineReport> {
  return runWithHeavyJobMutex(async () => {
    const homeDir = opts.homeDir ?? homedir()
    const reportsDir = opts.reportsDir ?? getMorningReportsDir(homeDir)
    const nowDate = (opts.now ?? (() => new Date()))()
    const dateStr = todayDateString(nowDate)
    const reportPath = getMorningReportPath(dateStr, reportsDir)

    if (!opts.force && existsSync(reportPath)) {
      try {
        return JSON.parse(readFileSync(reportPath, 'utf8')) as MorningRoutineReport
      } catch { /* regenerate if unreadable */ }
    }

    const startedAt = nowDate.toISOString()
    const repos = await (opts.scanReposFn ?? (() => scanWorkshopRepos()))()
    const syncable = repos.filter((r) => Boolean(r.upstreamUrl) || r.mode === 'yami-fork')
    let syncedCount = 0
    let conflictCount = 0
    let blockedCount = 0
    let errorCount = 0
    const notes: string[] = []

    for (const repo of syncable) {
      try {
        const res = await (opts.syncRepoFn ?? ((n) => syncWorkshopRepo(n)))(repo.name)
        if (res.status === 'synced') syncedCount++
        else if (res.status === 'conflict') { conflictCount++; notes.push(`${repo.name}: conflict`) }
        else if (res.status === 'blocked') { blockedCount++; notes.push(`${repo.name}: blocked by mini scan`) }
        else { errorCount++; notes.push(`${repo.name}: ${res.summary}`) }
      } catch (err) {
        errorCount++
        notes.push(`${repo.name}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }

    const miniScan = await (opts.miniScanFn ?? (() => runMalwareScan({ mode: 'mini' })))()
    let trashPurged = 0
    try { trashPurged = (opts.purgeTrashFn ?? (() => (opts.homeDir ? new SafeDelete(opts.homeDir) : safeDeleter()).purge().length))() } catch (err) { notes.push(`trash: ${err instanceof Error ? err.message : String(err)}`) }
    const plan = await (opts.cleanupPlanFn ?? (() => readBackupCleanupPlan(false)))()
    const safeRepos = plan.repos.filter((r) => r.safeToDelete)
    const fullDue = weeklyFullScanDue(reportsDir, undefined, nowDate.getTime())
    const memMiB = (opts.memAvailableFn ?? (() => readMemAvailableMiB()))()
    const weeklyFullScanNote = fullDue
      ? isClamavAllowed(memMiB)
        ? 'Weekly full laptop scan is due (RAM OK for clamscan).'
        : `Weekly full laptop scan is due, but MemAvailable (${memMiB ?? 'unknown'} MiB) <= 1843 MiB; clamscan will be skipped.`
      : undefined

    let vaultBackup: VaultMorningSummary = { ran: false, ok: true, note: 'Vault not configured' }
    try {
      vaultBackup = await (opts.vaultBackupFn ?? (() => runNightlyVaultBackup(dateStr)))()
    } catch (err) {
      vaultBackup = { ran: true, ok: false, note: err instanceof Error ? err.message : String(err) }
    }

    const report: MorningRoutineReport = {
      date: dateStr,
      startedAt,
      finishedAt: (opts.now ?? (() => new Date()))().toISOString(),
      trigger: opts.trigger ?? 'manual',
      syncSummary: { totalRepos: repos.length, syncedCount, conflictCount, blockedCount, errorCount, notes },
      miniScan,
      cleanupProposal: {
        safeReposCount: plan.safeReposCount,
        totalSafeReposBytes: plan.totalSafeReposBytes,
        reclaimableCount: plan.reclaimable.length,
        totalReclaimableBytes: plan.totalReclaimableBytes,
        sampleSafeRepos: safeRepos.slice(0, 10).map((r) => ({ name: r.name, path: r.path, bytes: r.bytes }))
      },
      weeklyFullScanDue: fullDue,
      trashPurged,
      weeklyFullScanNote,
      vaultBackup,
      requiresUserApproval:
        plan.safeReposCount > 0 ||
        plan.reclaimable.length > 0 ||
        miniScan.counts.critical > 0 ||
        miniScan.counts.high > 0 ||
        conflictCount > 0 ||
        blockedCount > 0 ||
        (vaultBackup.ran && !vaultBackup.ok)
    }

    const final = withMorningV2(report, reportsDir, (opts.activityStatsFn ?? (() => cardActivityToday(cardActivity(), dateStr)))())
    mkdirSync(reportsDir, { recursive: true, mode: 0o700 })
    atomicWriteFileSync(reportPath, JSON.stringify(final, null, 2), { mode: 0o600 })
    emitMorning(final)
    return final
  })
}

export function getSystemdUnitPaths(homeDir = homedir()): { dir: string; servicePath: string; timerPath: string } {
  const dir = join(homeDir, '.config', 'systemd', 'user')
  return {
    dir,
    servicePath: join(dir, 'cosmic-morning-check.service'),
    timerPath: join(dir, 'cosmic-morning-check.timer')
  }
}

export async function getMorningTimerStatus(opts: { homeDir?: string; execFn?: ExecFileLike } = {}): Promise<MorningTimerStatus> {
  const { servicePath, timerPath } = getSystemdUnitPaths(opts.homeDir)
  const installed = existsSync(servicePath) && existsSync(timerPath)
  const execFn = opts.execFn ?? defaultExec
  let enabled = false
  let active = false
  let note: string | undefined

  if (installed) {
    const en = await execFn('systemctl', ['--user', 'is-enabled', 'cosmic-morning-check.timer'])
    enabled = en.ok && en.stdout.trim() === 'enabled'
    const ac = await execFn('systemctl', ['--user', 'is-active', 'cosmic-morning-check.timer'])
    active = ac.ok && ac.stdout.trim() === 'active'
    if (!en.ok && en.stderr) note = en.stderr.trim().slice(0, 160)
  }

  return { installed, enabled, active, servicePath, timerPath, onCalendar: ON_CALENDAR, note }
}

export async function installMorningTimer(
  opts: { homeDir?: string; execPath?: string; execFn?: ExecFileLike } = {}
): Promise<MorningTimerStatus> {
  const { dir, servicePath, timerPath } = getSystemdUnitPaths(opts.homeDir)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const bin = opts.execPath ?? process.execPath
  const execLine =
    !opts.execPath && process.defaultApp && process.argv[1]
      ? `ExecStart=${bin} ${process.argv[1]} --morning-check`
      : `ExecStart=${bin} --morning-check`

  const serviceUnit = [
    '[Unit]',
    'Description=Cosmic-Browser 07:00 Morning Security & Workshop Check',
    'After=network-online.target',
    '',
    '[Service]',
    'Type=oneshot',
    'Nice=19',
    'IOSchedulingClass=idle',
    execLine,
    '',
    '[Install]',
    'WantedBy=default.target',
    ''
  ].join('\n')

  const timerUnit = [
    '[Unit]',
    'Description=Cosmic-Browser Daily 07:00 Morning Routine Timer',
    '',
    '[Timer]',
    `OnCalendar=${ON_CALENDAR}`,
    'Persistent=true',
    'Unit=cosmic-morning-check.service',
    '',
    '[Install]',
    'WantedBy=timers.target',
    ''
  ].join('\n')

  atomicWriteFileSync(servicePath, serviceUnit, { mode: 0o644 })
  atomicWriteFileSync(timerPath, timerUnit, { mode: 0o644 })

  const execFn = opts.execFn ?? defaultExec
  await execFn('systemctl', ['--user', 'daemon-reload'])
  await execFn('systemctl', ['--user', 'enable', '--now', 'cosmic-morning-check.timer'])
  return getMorningTimerStatus({ homeDir: opts.homeDir, execFn })
}

export async function runMorningCatchUpIfMissing(opts: MorningRoutineOptions = {}): Promise<MorningRoutineReport | null> {
  try {
    const reportsDir = opts.reportsDir ?? getMorningReportsDir(opts.homeDir)
    if (!isMorningReportMissingForToday(reportsDir, (opts.now ?? (() => new Date()))())) {
      return null
    }
    return await runMorningRoutine({ ...opts, trigger: 'startup-catchup' })
  } catch {
    return null
  }
}
