// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WorkshopSyncPage } from '../../src/renderer/src/components/smart-ai/person/WorkshopSyncPage'
import { MalwareScannerPage } from '../../src/renderer/src/components/smart-ai/person/MalwareScannerPage'

afterEach(cleanup)

describe('Wave 4 L11 UI: MorningRoutineBanner & InfectedBranchTriagePanel', () => {
  it('renders morning timer status & report in WorkshopSyncPage and triggers manual morning check', async () => {
    const runMorning = vi.fn(async () => ({
      ok: true,
      value: {
        date: '2026-11-26',
        startedAt: '2026-11-26T07:00:00Z',
        finishedAt: '2026-11-26T07:01:00Z',
        trigger: 'manual',
        syncSummary: { totalRepos: 2, syncedCount: 2, conflictCount: 0, blockedCount: 0, errorCount: 0, notes: [] },
        miniScan: { at: 1, mode: 'mini', durationMs: 100, exitCode: 0, memAvailableMiB: 3000, clamavRan: false, iocFileUsed: null, suppressedAllowlistCount: 0, findings: [], counts: { critical: 0, high: 0, check: 0, login: 0, info: 0 }, toolsRun: [] },
        cleanupProposal: { safeReposCount: 1, totalSafeReposBytes: 1024, reclaimableCount: 0, totalReclaimableBytes: 0, sampleSafeRepos: [{ name: 'old-repo', path: '/tmp/old-repo', bytes: 1024 }] },
        weeklyFullScanDue: true,
        weeklyFullScanNote: 'Weekly full laptop scan is due.',
        requiresUserApproval: true
      }
    }))
    const approveCleanup = vi.fn(async () => ({
      ok: true,
      value: { deletedRepos: [{ path: '/tmp/old-repo', freedBytes: 1024 }], cleanedTargets: [], rejected: [], totalFreedBytes: 1024 }
    }))

    ;(window as unknown as { api: unknown }).api = {
      collections: {
        laptopWorkshopList: vi.fn(async () => ({ ok: true, value: [] })),
        laptopMorningTimerStatus: vi.fn(async () => ({
          ok: true,
          value: { installed: true, enabled: true, active: true, servicePath: '/tmp/s', timerPath: '/tmp/t', onCalendar: '*-*-* 07:00:00' }
        })),
        laptopMorningReport: vi.fn(async () => ({ ok: true, value: null })),
        laptopMorningRun: runMorning,
        laptopMorningTimerInstall: vi.fn(async () => ({
          ok: true,
          value: { installed: true, enabled: true, active: true, servicePath: '/tmp/s', timerPath: '/tmp/t', onCalendar: '*-*-* 07:00:00' }
        })),
        laptopBackupCleanupExecute: approveCleanup
      }
    }

    render(<WorkshopSyncPage />)
    await act(async () => undefined)
    expect(screen.getByTestId('morning-routine-banner').textContent).toContain('Installed & Enabled')

    await act(async () => {
      fireEvent.click(screen.getByTestId('morning-run-btn'))
    })
    expect(runMorning).toHaveBeenCalledWith({ force: true })
    expect(screen.getByTestId('morning-report-summary').textContent).toContain('2026-11-26')
    expect(screen.getByTestId('morning-approval-box').textContent).toContain('old-repo')

    await act(async () => {
      fireEvent.click(screen.getByTestId('morning-approve-cleanup-btn'))
    })
    expect(approveCleanup).toHaveBeenCalledWith({ approvedRepoPaths: ['/tmp/old-repo'], approvedTargetIds: [] })
  })

  it('renders read-only infected branch triage in MalwareScannerPage', async () => {
    ;(window as unknown as { api: unknown }).api = {
      collections: {
        laptopMalwareCategories: vi.fn(async () => ({ ok: true, value: [] })),
        laptopInfectedBranches: vi.fn(async () => ({
          ok: true,
          value: [
            {
              repoName: 'Orbit-Dashboards',
              repoPath: '/home/creator/Desktop/Orbit-Dashboards',
              exists: true,
              currentBranch: 'main',
              infectedBranches: ['bad-branch'],
              dirtyCount: 0,
              recommendedCommands: ['git -C "/home/creator/Desktop/Orbit-Dashboards" branch -D "bad-branch"'],
              status: 'needs-triage'
            }
          ]
        }))
      }
    }

    render(<MalwareScannerPage />)
    await act(async () => undefined)
    const panel = screen.getByTestId('infected-branch-triage')
    expect(panel.textContent).toContain('Orbit-Dashboards')
    expect(panel.textContent).toContain('bad-branch')
  })
})
