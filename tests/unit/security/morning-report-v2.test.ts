import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { runMorningRoutine } from '../../../src/main/laptop/morning-routine'
import {
  buildMorningVerdict,
  loadMorningReportHistory
} from '../../../src/main/laptop/morning-report-v2'
import type { MorningRoutineReport } from '../../../src/shared/laptop-routine'

function makeCleanDeps(homeDir: string) {
  return {
    homeDir,
    scanReposFn: async () => [],
    miniScanFn: async () => ({
      at: Date.now(),
      mode: 'mini' as const,
      durationMs: 5,
      exitCode: 0,
      memAvailableMiB: 8192,
      clamavRan: false,
      iocFileUsed: null,
      suppressedAllowlistCount: 0,
      findings: [],
      counts: { critical: 0, high: 0, check: 0, login: 0, info: 0 },
      toolsRun: ['polinrider']
    }),
    cleanupPlanFn: async () => ({
      at: Date.now(),
      repos: [],
      reclaimable: [],
      safeReposCount: 0,
      totalSafeReposBytes: 0,
      totalReclaimableBytes: 0
    }),
    purgeTrashFn: () => 0,
    vaultBackupFn: async () => ({ ran: true, ok: true, snapshotId: 'snap-1', filesCount: 4, backends: ['local'] })
  }
}

describe('Ticket 28: Morning Report v2', () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'cosmic-morning-v2-'))
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('runs missed 07:00 catch-up once at next start and never twice on the same day', async () => {
    const reportsDir = join(root, 'reports')
    const scanReposFn = vi.fn().mockResolvedValue([])
    const base = { ...makeCleanDeps(root), reportsDir, scanReposFn, now: () => new Date('2026-11-27T08:30:00Z') }

    const first = await runMorningRoutine({ ...base, trigger: 'startup-catchup' })
    expect(first.date).toBe('2026-11-27')
    expect(scanReposFn).toHaveBeenCalledTimes(1)

    const second = await runMorningRoutine({ ...base, trigger: 'startup-catchup' })
    expect(second.date).toBe('2026-11-27')
    expect(scanReposFn).toHaveBeenCalledTimes(1)
  })

  it('renders clean All good verdict with vault & activity stats and 30-day history trend', () => {
    const reportsDir = join(root, 'history')
    mkdirSync(reportsDir, { recursive: true })
    const sample: MorningRoutineReport = {
      date: '2026-11-27',
      startedAt: '2026-11-27T07:00:00Z',
      finishedAt: '2026-11-27T07:01:00Z',
      trigger: 'systemd',
      syncSummary: { totalRepos: 3, syncedCount: 3, conflictCount: 0, blockedCount: 0, errorCount: 0, notes: [] },
      miniScan: {
        at: 1, mode: 'mini', durationMs: 10, exitCode: 0, memAvailableMiB: 8192, clamavRan: false, iocFileUsed: null, suppressedAllowlistCount: 0,
        findings: [], counts: { critical: 0, high: 0, check: 0, login: 0, info: 0 }, toolsRun: []
      },
      cleanupProposal: { safeReposCount: 0, totalSafeReposBytes: 0, reclaimableCount: 0, totalReclaimableBytes: 0, sampleSafeRepos: [] },
      weeklyFullScanDue: false,
      vaultBackup: { ran: true, ok: true, snapshotId: 'snap-1', filesCount: 12, backends: ['github:yamiclaws/cosmic-vault'] },
      cardActivityStats: { totalEventsToday: 42, activeCardsCount: 3 },
      requiresUserApproval: false
    }
    writeFileSync(join(reportsDir, '2026-11-27.json'), JSON.stringify(sample))

    const verdict = buildMorningVerdict(sample)
    expect(verdict.allGood).toBe(true)
    expect(verdict.headline).toContain('All good')
    expect(verdict.vaultSummary).toContain('12 files')
    expect(verdict.activitySummary).toContain('42 event(s)')

    const history = loadMorningReportHistory(reportsDir, 30)
    expect(history).toEqual([{ date: '2026-11-27', findingsCount: 0, syncedRepos: 3, vaultOk: true }])
  })
})
