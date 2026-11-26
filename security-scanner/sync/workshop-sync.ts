import { mkdtempSync } from 'node:fs'
import { safeDeleter } from '../cleanup/safe-delete'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { MalwareScanReport, WorkshopRepoEntry, WorkshopSyncResult } from '../../src/shared/laptop'
import { runMalwareScan, runWithHeavyJobMutex } from '../core/runner'
import {
  DEFAULT_MANIFEST_PATH,
  DEFAULT_WORKSHOP_DIR,
  readWorkshopManifest,
  runNiceCommand,
  sanitizeGitUrl,
  scanWorkshopRepos,
  writeWorkshopManifest
} from './workshop-manifest'

export interface SyncWorkshopOptions {
  workshopDir?: string
  manifestPath?: string
  execFn?: typeof runNiceCommand
  runMiniScan?: (targetPath: string) => Promise<MalwareScanReport>
}

function updateRepoRecord(
  repos: WorkshopRepoEntry[],
  target: WorkshopRepoEntry,
  status: WorkshopRepoEntry['lastStatus'],
  syncedAt: string,
  conflictReport?: string
): void {
  target.lastStatus = status
  if (status === 'synced') target.lastSyncedAt = syncedAt
  target.conflictReport = conflictReport
  const idx = repos.findIndex((r) => r.path === target.path)
  if (idx >= 0) repos[idx] = target
}

function buildConflictReport(repo: WorkshopRepoEntry, files: string[], detail: string): string {
  const fileList = files.length > 0 ? files.map((f) => `  - ${f}`).join('\n') : '  - (see git status)'
  return [
    `Conflict in ${repo.name} (${repo.mode}) while syncing ${repo.customBranch} with upstream/${repo.defaultBranch}.`,
    `Rebase/merge was aborted cleanly so your working tree is untouched.`,
    `Conflicted files:`,
    fileList,
    `Next step:`,
    `  cd ${repo.path} && git rebase upstream/${repo.defaultBranch}`,
    detail ? `Detail: ${sanitizeGitUrl(detail)}` : ''
  ].filter(Boolean).join('\n')
}

function isScanBlocked(scan: MalwareScanReport): boolean {
  return scan.counts.critical > 0 || scan.counts.high > 0
}

async function syncUpstreamTrack(
  repo: WorkshopRepoEntry,
  execFn: typeof runNiceCommand,
  runMini: (p: string) => Promise<MalwareScanReport>,
  syncedAt: string
): Promise<WorkshopSyncResult> {
  const fetchRes = await execFn('git', ['-C', repo.path, 'fetch', 'origin'], repo.path, 30_000)
  if (!fetchRes.ok) {
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'error',
      summary: `git fetch origin failed: ${sanitizeGitUrl(fetchRes.stderr)}`, syncedAt
    }
  }

  let miniScan: MalwareScanReport
  const headSha = (await execFn('git', ['-C', repo.path, 'rev-parse', 'HEAD'], repo.path, 5000)).stdout.trim()
  const fetchSha = (await execFn('git', ['-C', repo.path, 'rev-parse', 'FETCH_HEAD'], repo.path, 5000)).stdout.trim()
  if (headSha && fetchSha && headSha !== fetchSha) {
    const tmpBase = mkdtempSync(join(tmpdir(), 'ws-scan-'))
    const scanDir = join(tmpBase, 'wt')
    try {
      const wt = await execFn('git', ['-C', repo.path, 'worktree', 'add', '--detach', scanDir, fetchSha], repo.path, 15_000)
      miniScan = await runMini(wt.ok ? scanDir : repo.path)
    } finally {
      await execFn('git', ['-C', repo.path, 'worktree', 'remove', '--force', scanDir], repo.path, 10_000)
      safeDeleter().removeOwned(tmpBase, tmpdir())
    }
  } else {
    miniScan = await runMini(repo.path)
  }
  if (isScanBlocked(miniScan)) {
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'blocked',
      summary: `Pre-pull mini scan blocked (${miniScan.counts.critical} CRITICAL, ${miniScan.counts.high} HIGH)`,
      miniScan, syncedAt
    }
  }

  const pullRes = await execFn('git', ['-C', repo.path, 'pull', '--ff-only'], repo.path, 30_000)
  if (!pullRes.ok) {
    const conflictReport = buildConflictReport(repo, [], pullRes.stderr || 'Non-fast-forward divergence')
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'conflict',
      summary: `git pull --ff-only halted: local branch diverged from origin`,
      conflictReport, miniScan, syncedAt
    }
  }

  return {
    repoName: repo.name, path: repo.path, mode: repo.mode, ok: true, status: 'synced',
    summary: `Fast-forwarded ${repo.defaultBranch} from origin (mini scan clean)`,
    miniScan, syncedAt
  }
}

async function syncYamiFork(
  repo: WorkshopRepoEntry,
  execFn: typeof runNiceCommand,
  runMini: (p: string) => Promise<MalwareScanReport>,
  syncedAt: string
): Promise<WorkshopSyncResult> {
  if (!repo.upstreamUrl) {
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'error',
      summary: 'Missing upstream remote. Run Discover Upstreams first.', syncedAt
    }
  }

  const fetchUp = await execFn('git', ['-C', repo.path, 'fetch', 'upstream'], repo.path, 30_000)
  if (!fetchUp.ok) {
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'error',
      summary: `git fetch upstream failed: ${sanitizeGitUrl(fetchUp.stderr)}`, syncedAt
    }
  }
  await execFn('git', ['-C', repo.path, 'fetch', 'origin'], repo.path, 30_000)

  const coMain = await execFn('git', ['-C', repo.path, 'checkout', repo.defaultBranch], repo.path, 10_000)
  if (!coMain.ok) {
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'error',
      summary: `Could not checkout ${repo.defaultBranch}: ${sanitizeGitUrl(coMain.stderr)}`, syncedAt
    }
  }

  const ffMain = await execFn('git', ['-C', repo.path, 'merge', '--ff-only', `upstream/${repo.defaultBranch}`], repo.path, 20_000)
  if (!ffMain.ok) {
    const conflictReport = buildConflictReport(repo, [], ffMain.stderr || `${repo.defaultBranch} cannot fast-forward`)
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'conflict',
      summary: `Fast-forward of ${repo.defaultBranch} from upstream/${repo.defaultBranch} halted`,
      conflictReport, syncedAt
    }
  }

  const hasCustom = await execFn('git', ['-C', repo.path, 'rev-parse', '--verify', repo.customBranch], repo.path, 5000)
  const coCustom = hasCustom.ok
    ? await execFn('git', ['-C', repo.path, 'checkout', repo.customBranch], repo.path, 10_000)
    : await execFn('git', ['-C', repo.path, 'checkout', '-b', repo.customBranch, repo.defaultBranch], repo.path, 10_000)
  if (!coCustom.ok) {
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'error',
      summary: `Could not checkout ${repo.customBranch}: ${sanitizeGitUrl(coCustom.stderr)}`, syncedAt
    }
  }

  const rebaseRes = await execFn('git', ['-C', repo.path, 'rebase', `upstream/${repo.defaultBranch}`], repo.path, 30_000)
  if (!rebaseRes.ok) {
    const diffRes = await execFn('git', ['-C', repo.path, 'diff', '--name-only', '--diff-filter=U'], repo.path, 5000)
    const conflictFiles = diffRes.stdout.split('\n').map((s) => s.trim()).filter(Boolean)
    await execFn('git', ['-C', repo.path, 'rebase', '--abort'], repo.path, 5000)
    const conflictReport = buildConflictReport(repo, conflictFiles, rebaseRes.stderr)
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'conflict',
      summary: `Rebase conflict on ${repo.customBranch} (${conflictFiles.length} file(s)) — aborted cleanly`,
      conflictFiles, conflictReport, syncedAt
    }
  }

  let miniScan: MalwareScanReport
  const headSha = (await execFn('git', ['-C', repo.path, 'rev-parse', 'HEAD'], repo.path, 5000)).stdout.trim()
  const fetchSha = (await execFn('git', ['-C', repo.path, 'rev-parse', 'FETCH_HEAD'], repo.path, 5000)).stdout.trim()
  if (headSha && fetchSha && headSha !== fetchSha) {
    const tmpBase = mkdtempSync(join(tmpdir(), 'ws-scan-'))
    const scanDir = join(tmpBase, 'wt')
    try {
      const wt = await execFn('git', ['-C', repo.path, 'worktree', 'add', '--detach', scanDir, fetchSha], repo.path, 15_000)
      miniScan = await runMini(wt.ok ? scanDir : repo.path)
    } finally {
      await execFn('git', ['-C', repo.path, 'worktree', 'remove', '--force', scanDir], repo.path, 10_000)
      safeDeleter().removeOwned(tmpBase, tmpdir())
    }
  } else {
    miniScan = await runMini(repo.path)
  }
  if (isScanBlocked(miniScan)) {
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'blocked',
      summary: `Pre-push mini scan blocked (${miniScan.counts.critical} CRITICAL, ${miniScan.counts.high} HIGH)`,
      miniScan, syncedAt
    }
  }

  const pushRes = await execFn('git', ['-C', repo.path, 'push', '--force-with-lease', 'origin', repo.customBranch], repo.path, 30_000)
  if (!pushRes.ok) {
    return {
      repoName: repo.name, path: repo.path, mode: repo.mode, ok: false, status: 'error',
      summary: `git push origin ${repo.customBranch} failed: ${sanitizeGitUrl(pushRes.stderr)}`,
      miniScan, syncedAt
    }
  }

  return {
    repoName: repo.name, path: repo.path, mode: repo.mode, ok: true, status: 'synced',
    summary: `Synced ${repo.defaultBranch} + rebased & pushed ${repo.customBranch} to origin (mini scan clean)`,
    miniScan, syncedAt
  }
}

export async function syncWorkshopRepo(repoName: string, opts: SyncWorkshopOptions = {}): Promise<WorkshopSyncResult> {
  return runWithHeavyJobMutex(async () => {
    const workshopDir = opts.workshopDir ?? DEFAULT_WORKSHOP_DIR
    const manifestPath = opts.manifestPath ?? DEFAULT_MANIFEST_PATH
    const execFn = opts.execFn ?? runNiceCommand
    const runMini = opts.runMiniScan ?? ((targetPath: string) => runMalwareScan({ mode: 'mini', targetPath }))
    const syncedAt = new Date().toISOString()

    let repos = readWorkshopManifest(manifestPath)
    if (repos.length === 0) {
      repos = await scanWorkshopRepos(workshopDir, manifestPath)
    }
    const repo = repos.find((r) => r.name === repoName || r.path === repoName)
    if (!repo) {
      throw new Error(`Workshop repo not found in manifest: ${repoName}`)
    }

    const result = repo.mode === 'yami-fork'
      ? await syncYamiFork(repo, execFn, runMini, syncedAt)
      : await syncUpstreamTrack(repo, execFn, runMini, syncedAt)

    updateRepoRecord(repos, repo, result.status, syncedAt, result.conflictReport)
    writeWorkshopManifest(repos, manifestPath)
    return result
  })
}
