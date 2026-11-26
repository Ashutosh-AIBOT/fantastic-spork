import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, extname, join } from 'node:path'
import { MiniWatchTrigger } from '../../../security-scanner/core/mini-v2'
import { runMalwareScan } from '../../../security-scanner/core/runner'
import { intelAgeDays, refreshThreatIntel } from '../../../security-scanner/intel/refresh'
import type { MalwareScanMode, MalwareScanReport } from '../../shared/laptop'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { log } from '../logging'
import { readLastFullScanAt } from './morning-routine'

/** Files that queue a Mini when they land in a watched folder: archives, installers, scripts and executables. */
const RISKY_EXT = new Set(['.zip', '.tar', '.gz', '.tgz', '.xz', '.7z', '.rar', '.deb', '.rpm', '.appimage', '.exe', '.msi', '.dmg', '.pkg', '.sh', '.bat', '.ps1', '.jar', '.vsix', '.whl', '.crx', '.xpi'])
const DAY = 24 * 60 * 60 * 1000

export interface ScanScheduleDeps {
  scan: (req: { mode: MalwareScanMode; targetPath?: string }) => Promise<MalwareScanReport>
  now: () => Date
  lastFullAt: () => number | null
  onAcPower: () => boolean
  isDir: (p: string) => boolean
  exists: (p: string) => boolean
  /** Called when an automatic scan found HIGH/CRITICAL (a desktop notification in the app). */
  alert: (title: string, body: string) => void
  /** Where the last automatic result is kept for the Overview badge. */
  statePath: string
  /** Days since threat intel was refreshed (null = never) and the refresh itself (daily). */
  intelAgeDays: () => number | null
  refreshIntel: () => Promise<unknown>
}

/**
 * What a new entry in a watched folder should scan, or null to ignore it.
 * A new repo (a folder with `.git`) is scanned on its own; a risky file scans its folder (Mini only looks at changed files).
 */
export function miniTargetFor(path: string, deps: Pick<ScanScheduleDeps, 'isDir' | 'exists'>): string | null {
  const name = basename(path)
  if (name.startsWith('.') || name.endsWith('.part') || name.endsWith('.crdownload')) return null
  if (deps.isDir(path)) return deps.exists(join(path, '.git')) ? path : null
  return RISKY_EXT.has(extname(name).toLowerCase()) ? dirname(path) : null
}

/** The most recent Sunday 03:00 (local time) at or before `now`. */
export function lastScheduledFullSlot(now: Date): Date {
  const slot = new Date(now)
  slot.setHours(3, 0, 0, 0)
  slot.setDate(slot.getDate() - slot.getDay())
  if (slot.getTime() > now.getTime()) slot.setDate(slot.getDate() - 7)
  return slot
}

/**
 * Full is due when this week's Sunday 03:00 slot has passed without a Full since it.
 * A run that is overdue by more than a day waits for AC power (it is the heaviest job of the week).
 */
export function fullScanDueNow(now: Date, lastFullAt: number | null, onAcPower: boolean): boolean {
  const slot = lastScheduledFullSlot(now).getTime()
  if (lastFullAt !== null && lastFullAt >= slot) return false
  const overdue = now.getTime() - slot > DAY
  return overdue ? onAcPower : true
}

export function realScheduleDeps(): ScanScheduleDeps {
  return {
    scan: (req) => runMalwareScan(req),
    now: () => new Date(),
    lastFullAt: () => readLastFullScanAt(),
    onAcPower: () => {
      try {
        const root = '/sys/class/power_supply'
        const ac = readdirSync(root).filter((d) => existsSync(join(root, d, 'online')))
        return ac.length === 0 || ac.some((d) => readFileSync(join(root, d, 'online'), 'utf8').trim() === '1')
      } catch { return true }
    },
    isDir: (p) => { try { return statSync(p).isDirectory() } catch { return false } },
    exists: existsSync,
    alert: (title, body) => {
      void import('electron').then(({ Notification }) => { if (Notification.isSupported()) new Notification({ title, body }).show() }).catch(() => undefined)
    },
    statePath: join(homedir(), '.cosmic-security', 'state', 'last-auto-scan.json'),
    intelAgeDays: () => intelAgeDays(),
    refreshIntel: () => refreshThreatIntel()
  }
}

/** Runs one automatic scan and records it; alerts only when something HIGH or CRITICAL is found (silent when clean). */
export async function runAutoScan(deps: ScanScheduleDeps, mode: MalwareScanMode, targetPath: string | undefined, reason: string): Promise<MalwareScanReport | null> {
  try {
    const report = await deps.scan({ mode, targetPath })
    const bad = report.counts.critical + report.counts.high
    atomicWriteFileSync(deps.statePath, JSON.stringify({ at: report.at, mode, targetPath: targetPath ?? null, reason, counts: report.counts, quarantined: report.quarantinedMarkerPath ?? null }, null, 2), { mode: 0o600 })
    log.info('automatic scan finished', { mode, reason, high: report.counts.high, critical: report.counts.critical })
    if (bad > 0) deps.alert('Cosmic security: action needed', `${bad} serious finding(s) in ${targetPath ?? mode} (${reason}). Open Security Center.`)
    return report
  } catch (e) {
    log.warn('automatic scan failed', { mode, reason, error: e instanceof Error ? e.message : String(e) })
    return null
  }
}

/** Starts the automatic scans: Mini on new downloads / new repos, and the weekly Full. Returns a stop function. */
export function startScanSchedule(deps: ScanScheduleDeps = realScheduleDeps(), watchDirs = [join(homedir(), 'Downloads'), join(homedir(), 'Desktop', 'Creator-Workshop')]): () => void {
  const watcher = new MiniWatchTrigger(watchDirs, async (path) => {
    const target = miniTargetFor(path, deps)
    if (target) await runAutoScan(deps, 'mini', target, `new item: ${basename(path)}`)
  })
  watcher.start()
  let fullRunning = false
  const checkFull = (): void => {
    if (fullRunning || !fullScanDueNow(deps.now(), deps.lastFullAt(), deps.onAcPower())) return
    fullRunning = true
    void runAutoScan(deps, 'full', undefined, 'weekly Sunday 03:00').finally(() => { fullRunning = false })
  }
  let intelRunning = false
  const checkIntel = (): void => {
    const age = deps.intelAgeDays()
    if (intelRunning || (age !== null && age < 1)) return
    intelRunning = true
    void deps.refreshIntel().catch((e) => log.warn('threat intel refresh failed', { error: String(e) })).finally(() => { intelRunning = false })
  }
  const tick = (): void => { checkIntel(); checkFull() }
  const fullTimer = setInterval(tick, 15 * 60 * 1000)
  fullTimer.unref?.()
  return () => { clearInterval(fullTimer); watcher.stop() }
}
