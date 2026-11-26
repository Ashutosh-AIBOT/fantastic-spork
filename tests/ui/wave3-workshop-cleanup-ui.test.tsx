// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { WorkshopSyncPage } from '../../src/renderer/src/components/smart-ai/person/WorkshopSyncPage'
import { BackupCleanupPage } from '../../src/renderer/src/components/smart-ai/person/BackupCleanupPage'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Wave 3 UI: WorkshopSyncPage & BackupCleanupPage', () => {
  it('renders WorkshopSyncPage, discovers upstreams, and surfaces conflict reports', async () => {
    const repo = {
      name: 'demo-repo',
      path: '/home/creator/Desktop/Creator-Workshop/demo-repo',
      mode: 'yami-fork' as const,
      originUrl: 'https://github.com/yamilogic/demo-repo.git',
      upstreamUrl: null,
      defaultBranch: 'main',
      customBranch: 'yami',
      diskBytes: 2_500_000,
      lastSyncedAt: null,
      lastStatus: 'idle' as const
    }
    const laptopWorkshopList = vi.fn().mockResolvedValue({ ok: true, value: [repo] })
    const laptopWorkshopDiscover = vi.fn().mockResolvedValue({
      ok: true,
      value: { updated: 1, repos: [{ ...repo, upstreamUrl: 'https://github.com/up/demo-repo.git' }], notes: [] }
    })
    const laptopWorkshopSync = vi.fn().mockResolvedValue({
      ok: true,
      value: {
        repoName: 'demo-repo',
        path: repo.path,
        mode: 'yami-fork',
        ok: false,
        status: 'conflict',
        summary: 'Rebase conflict on yami (1 file(s))',
        conflictFiles: ['README.md'],
        conflictReport: 'Conflict in demo-repo\n  - README.md',
        syncedAt: new Date().toISOString()
      }
    })

    ;(window as unknown as { api: unknown }).api = {
      collections: {
        laptopWorkshopList,
        laptopWorkshopDiscover,
        laptopWorkshopSetMode: vi.fn().mockResolvedValue({ ok: true, value: [repo] }),
        laptopWorkshopSync
      }
    }

    render(<WorkshopSyncPage />)
    await screen.findByTestId('workshop-repo-demo-repo')
    fireEvent.click(screen.getByTestId('workshop-discover-btn'))
    await waitFor(() => expect(laptopWorkshopDiscover).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByTestId('workshop-sync-demo-repo'))
    const resultBox = await screen.findByTestId('workshop-last-result')
    expect(resultBox.textContent).toContain('CONFLICT')
    expect(resultBox.textContent).toContain('README.md')
  })

  it('renders BackupCleanupPage with per-item checkboxes and executes only approved items', async () => {
    const plan = {
      at: Date.now(),
      safeReposCount: 1,
      totalSafeReposBytes: 5_000_000,
      totalReclaimableBytes: 10_000_000,
      repos: [
        {
          name: 'safe-repo',
          path: '/home/creator/safe-repo',
          bytes: 5_000_000,
          branch: 'main',
          dirtyCount: 0,
          remote: 'https://github.com/yamilogic/safe-repo.git',
          hasRemote: true,
          aheadCount: 0,
          stashCount: 0,
          lastCommitAt: '2026-11-26T00:00:00Z',
          safeToDelete: true
        },
        {
          name: 'dirty-repo',
          path: '/home/creator/dirty-repo',
          bytes: 3_000_000,
          branch: 'main',
          dirtyCount: 2,
          remote: '',
          hasRemote: false,
          aheadCount: 0,
          stashCount: 0,
          lastCommitAt: '2026-11-26T00:00:00Z',
          safeToDelete: false
        }
      ],
      reclaimable: [
        { id: 'docker-dangling', kind: 'docker-dangling' as const, label: 'Docker Dangling Images', bytes: 10_000_000, commandHint: 'docker image prune -f' }
      ]
    }
    const laptopBackupCleanupPlan = vi.fn().mockResolvedValue({ ok: true, value: plan })
    const laptopBackupCleanupExecute = vi.fn().mockResolvedValue({
      ok: true,
      value: { deletedRepos: [{ path: '/home/creator/safe-repo', freedBytes: 5_000_000 }], cleanedTargets: [], rejected: [], totalFreedBytes: 5_000_000 }
    })

    ;(window as unknown as { api: unknown }).api = {
      collections: { laptopBackupCleanupPlan, laptopBackupCleanupExecute }
    }

    render(<BackupCleanupPage />)
    await screen.findByTestId('cleanup-repo-safe-repo')
    expect(screen.getByTestId('repo-badge-safe-repo').textContent).toBe('SAFE TO DELETE')
    expect(screen.getByTestId('repo-badge-dirty-repo').textContent).toContain('NO REMOTE')

    const dirtyCheckbox = screen.getByTestId('cleanup-repo-dirty-repo').querySelector('input')!
    expect(dirtyCheckbox.disabled).toBe(true)

    const execBtn = screen.getByTestId('cleanup-execute-btn') as HTMLButtonElement
    expect(execBtn.disabled).toBe(true)

    const safeCheckbox = screen.getByTestId('cleanup-repo-safe-repo').querySelector('input')!
    fireEvent.click(safeCheckbox)
    expect(execBtn.disabled).toBe(false)

    fireEvent.click(execBtn)
    await waitFor(() => expect(laptopBackupCleanupExecute).toHaveBeenCalledWith({
      approvedRepoPaths: ['/home/creator/safe-repo'],
      approvedTargetIds: []
    }))
  })
})
