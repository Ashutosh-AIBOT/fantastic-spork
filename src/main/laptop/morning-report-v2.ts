import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { MorningRoutineReport } from '../../shared/laptop-routine'

export interface MorningTrendPoint {
  date: string
  findingsCount: number
  syncedRepos: number
  vaultOk: boolean
}

export interface MorningVerdictSummary {
  allGood: boolean
  headline: string
  vaultSummary: string
  activitySummary: string
  cleanupSummary: string
}

export function loadMorningReportHistory(reportsDir: string, maxDays = 30): MorningTrendPoint[] {
  if (!existsSync(reportsDir)) return []
  const files = readdirSync(reportsDir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort()
    .slice(-maxDays)
  const points: MorningTrendPoint[] = []
  for (const f of files) {
    try {
      const r = JSON.parse(readFileSync(join(reportsDir, f), 'utf8')) as MorningRoutineReport
      const c = r.miniScan.counts
      points.push({
        date: r.date,
        findingsCount: c.critical + c.high + c.check,
        syncedRepos: r.syncSummary.syncedCount,
        vaultOk: r.vaultBackup ? r.vaultBackup.ok : true
      })
    } catch { /* skip corrupt */ }
  }
  return points
}

export function buildMorningVerdict(report: MorningRoutineReport): MorningVerdictSummary {
  const c = report.miniScan.counts
  const actionable = c.critical + c.high + c.check
  const allGood =
    actionable === 0 &&
    report.syncSummary.conflictCount === 0 &&
    report.syncSummary.blockedCount === 0 &&
    report.syncSummary.errorCount === 0 &&
    (report.vaultBackup ? report.vaultBackup.ok : true)

  const vaultSummary = report.vaultBackup?.ran
    ? `Vault: ${report.vaultBackup.ok ? 'OK' : 'Failed'} (${report.vaultBackup.filesCount ?? 0} files)`
    : 'Vault: not configured'
  const activitySummary = report.cardActivityStats
    ? `Activity: ${report.cardActivityStats.totalEventsToday} event(s) across ${report.cardActivityStats.activeCardsCount} card(s)`
    : 'Activity: 0 events'
  const cleanupSummary = `Cleanup: ${report.cleanupProposal.safeReposCount} repo(s), ${report.cleanupProposal.reclaimableCount} reclaimable item(s)`

  const headline = allGood
    ? `All good — 0 new findings (${report.syncSummary.syncedCount}/${report.syncSummary.totalRepos} repos synced)`
    : `${actionable} finding(s) (${c.critical} critical, ${c.high} high, ${c.check} check) — approval needed`

  return { allGood, headline, vaultSummary, activitySummary, cleanupSummary }
}
