import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

/** Ignored files that may be the only copy: env files, keys, local databases and data dumps. */
const ONLY_COPY = /(^|\/)(\.env[^/]*|[^/]+\.(pem|key|p12|pfx|kdbx|sqlite3?|db|dump|bak))$|(^|\/)(secrets?|credentials)(\/|$)/i

export type BackupCompleteness = 'full' | 'partial' | 'none'

export interface RepoBackupAssessment {
  repoPath: string
  backedUp: BackupCompleteness
  remoteUrl: string | null
  unpushedBranches: string[]
  stashesCount: number
  untrackedFiles: string[]
  missing: string[]
  unusedDays: number
  bytes: number
  safeToSuggest: boolean
  recoveryHint: string
  reason: string
}

export type GitRunner = (repoDir: string, args: string[]) => Promise<{ ok: boolean; stdout: string; stderr: string }>

const defaultGitRunner: GitRunner = async (repoDir, args) => {
  try {
    const res = await execFileAsync('git', ['-C', repoDir, ...args], { timeout: 15_000, maxBuffer: 1024 * 1024 })
    return { ok: true, stdout: res.stdout, stderr: res.stderr }
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string; message?: string }
    return { ok: false, stdout: e.stdout ?? '', stderr: e.stderr ?? e.message ?? '' }
  }
}

export interface AssessRepoOptions {
  fetch?: boolean
  git?: GitRunner
  nowMs?: number
  isProtected?: boolean
  bytes?: number
}

export async function assessRepoBackup(
  repoPath: string,
  opts: AssessRepoOptions = {}
): Promise<RepoBackupAssessment> {
  const git = opts.git ?? defaultGitRunner
  const nowMs = opts.nowMs ?? Date.now()
  const bytes = opts.bytes ?? 0

  const remoteRes = await git(repoPath, ['remote', 'get-url', 'origin'])
  const remoteUrl = remoteRes.ok ? remoteRes.stdout.trim() || null : null
  if (!remoteUrl) {
    return {
      repoPath,
      backedUp: 'none',
      remoteUrl: null,
      unpushedBranches: [],
      stashesCount: 0,
      untrackedFiles: [],
      missing: ['No origin remote configured'],
      unusedDays: 0,
      bytes,
      safeToSuggest: false,
      recoveryHint: 'Push to a private GitHub remote before deleting',
      reason: 'No remote backup configured'
    }
  }

  if (opts.fetch) {
    await git(repoPath, ['fetch', '--all', '--prune'])
  }

  const branchesRes = await git(repoPath, ['for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/heads/'])
  const unpushedBranches: string[] = []
  for (const line of branchesRes.stdout.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const [branch, tip] = trimmed.split(/\s+/)
    if (!branch || !tip) continue
    const containsRes = await git(repoPath, ['branch', '-r', '--contains', tip])
    if (!containsRes.ok || !containsRes.stdout.trim()) {
      unpushedBranches.push(branch)
    }
  }

  const stashRes = await git(repoPath, ['stash', 'list'])
  const stashesCount = stashRes.ok ? stashRes.stdout.split('\n').filter((l) => l.trim().length > 0).length : 0

  const statusRes = await git(repoPath, ['status', '--porcelain', '--ignored'])
  const untrackedFiles: string[] = []
  let dirtyTracked = false
  for (const raw of statusRes.stdout.split('\n')) {
    if (!raw.trim()) continue
    const code = raw.slice(0, 2)
    const file = raw.slice(3).trim()
    if (code === '??' || (code === '!!' && ONLY_COPY.test(file))) {
      untrackedFiles.push(file)
    } else if (code === '!!') {
      // Ignored build output and dependencies (node_modules/, dist/, .venv/ …) can be rebuilt from the repo: not a loss.
      continue
    } else {
      dirtyTracked = true
    }
  }

  const lastCommitRes = await git(repoPath, ['log', '-1', '--format=%ct'])
  const commitSec = Number(lastCommitRes.stdout.trim())
  const unusedDays = Number.isFinite(commitSec) && commitSec > 0
    ? Math.max(0, Math.floor((nowMs - commitSec * 1000) / (24 * 60 * 60 * 1000)))
    : 0

  const missing: string[] = []
  if (unpushedBranches.length > 0) missing.push(`Unpushed branch(es): ${unpushedBranches.join(', ')}`)
  if (stashesCount > 0) missing.push(`${stashesCount} stash entry(ies)`)
  if (untrackedFiles.length > 0) missing.push(`Untracked/ignored file(s): ${untrackedFiles.join(', ')}`)
  if (dirtyTracked) missing.push('Uncommitted tracked changes')

  const backedUp: BackupCompleteness = missing.length === 0 ? 'full' : 'partial'
  const safeToSuggest = backedUp === 'full' && unusedDays > 60 && !opts.isProtected

  return {
    repoPath,
    backedUp,
    remoteUrl,
    unpushedBranches,
    stashesCount,
    untrackedFiles,
    missing,
    unusedDays,
    bytes,
    safeToSuggest,
    recoveryHint: `git clone ${remoteUrl}`,
    reason: backedUp === 'full'
      ? `Every local branch is on ${remoteUrl}, clean working tree, unused ${unusedDays}d`
      : `Partial backup: ${missing.join('; ')}`
  }
}

export async function runCleanupAdvisorV2(
  repoPaths: readonly string[],
  opts: AssessRepoOptions & { concurrency?: number; assessFn?: (p: string) => Promise<RepoBackupAssessment> } = {}
): Promise<RepoBackupAssessment[]> {
  const limit = Math.max(1, Math.min(4, opts.concurrency ?? 4))
  const results: RepoBackupAssessment[] = []
  let cursor = 0

  const worker = async (): Promise<void> => {
    while (cursor < repoPaths.length) {
      const idx = cursor++
      const path = repoPaths[idx]!
      const res = opts.assessFn ? await opts.assessFn(path) : await assessRepoBackup(path, opts)
      results[idx] = res
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, repoPaths.length) }, () => worker()))
  return results.sort((a, b) => b.bytes - a.bytes)
}
