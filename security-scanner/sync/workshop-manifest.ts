import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import type { WorkshopDiscoverResult, WorkshopRepoEntry, WorkshopSyncMode } from '../../src/shared/laptop'
import { buildNiceIoniceCommand } from '../core/runner'

const execFileAsync = promisify(execFile)

export const DEFAULT_WORKSHOP_DIR = join(homedir(), 'Desktop', 'Creator-Workshop')
export const DEFAULT_MANIFEST_PATH = join(homedir(), '.cosmic', 'workshop-repos.json')

/** Strips any embedded userinfo/tokens from git remote URLs so credentials are never stored or logged. */
export function sanitizeGitUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  return trimmed.replace(/^(https?:\/\/)([^/@\s]+@)/i, '$1')
}

export function parseGithubOwnerRepo(remoteUrl: string): { owner: string; repo: string } | null {
  const clean = sanitizeGitUrl(remoteUrl)
  const httpsMatch = clean.match(/github\.com\/([^/\s]+)\/([^/\s]+?)(?:\.git)?$/i)
  if (httpsMatch) return { owner: httpsMatch[1]!, repo: httpsMatch[2]! }
  const sshMatch = clean.match(/github\.com:([^/\s]+)\/([^/\s]+?)(?:\.git)?$/i)
  if (sshMatch) return { owner: sshMatch[1]!, repo: sshMatch[2]! }
  return null
}

export async function runNiceCommand(
  cmd: string,
  args: string[],
  cwd?: string,
  timeoutMs = 20_000
): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  const wrapped = buildNiceIoniceCommand(cmd, args)
  try {
    const res = await execFileAsync(wrapped.bin, wrapped.args, {
      cwd,
      timeout: timeoutMs,
      maxBuffer: 4_000_000
    })
    return { ok: true, stdout: res.stdout, stderr: res.stderr }
  } catch (e) {
    const err = e as { stdout?: unknown; stderr?: unknown; message?: string }
    return {
      ok: false,
      stdout: typeof err.stdout === 'string' ? err.stdout : '',
      stderr: sanitizeGitUrl(typeof err.stderr === 'string' ? err.stderr : err.message ?? '')
    }
  }
}

export function readWorkshopManifest(manifestPath = DEFAULT_MANIFEST_PATH): WorkshopRepoEntry[] {
  if (!existsSync(manifestPath)) return []
  try {
    const parsed = JSON.parse(readFileSync(manifestPath, 'utf8')) as { repos?: WorkshopRepoEntry[] } | WorkshopRepoEntry[]
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.repos) ? parsed.repos : []
    return list.map((r) => ({
      ...r,
      originUrl: sanitizeGitUrl(r.originUrl || ''),
      upstreamUrl: r.upstreamUrl ? sanitizeGitUrl(r.upstreamUrl) : null
    }))
  } catch {
    return []
  }
}

export function writeWorkshopManifest(repos: WorkshopRepoEntry[], manifestPath = DEFAULT_MANIFEST_PATH): void {
  mkdirSync(dirname(manifestPath), { recursive: true })
  const sanitized = repos.map((r) => ({
    ...r,
    originUrl: sanitizeGitUrl(r.originUrl),
    upstreamUrl: r.upstreamUrl ? sanitizeGitUrl(r.upstreamUrl) : null
  }))
  writeFileSync(manifestPath, JSON.stringify({ updatedAt: new Date().toISOString(), repos: sanitized }, null, 2), 'utf8')
}

async function detectRepoBranches(repoPath: string): Promise<{ defaultBranch: string; customBranch: string; hasCustomBranch: boolean }> {
  const sym = await runNiceCommand('git', ['-C', repoPath, 'symbolic-ref', 'refs/remotes/origin/HEAD'], undefined, 4000)
  let defaultBranch = sym.ok ? sym.stdout.trim().replace(/^refs\/remotes\/origin\//, '') : ''
  const branchesRes = await runNiceCommand('git', ['-C', repoPath, 'branch', '--format=%(refname:short)'], undefined, 4000)
  const branches = branchesRes.stdout.split('\n').map((b) => b.trim()).filter(Boolean)
  if (!defaultBranch) {
    defaultBranch = branches.includes('main') ? 'main' : branches.includes('master') ? 'master' : (branches[0] ?? 'main')
  }
  const matchedCustom = branches.includes('yami')
    ? 'yami'
    : branches.find((b) => b.startsWith('feature/nvidia-nim-'))
  return { defaultBranch, customBranch: matchedCustom ?? 'yami', hasCustomBranch: Boolean(matchedCustom) }
}

async function readDuBytes(repoPath: string): Promise<number> {
  const res = await runNiceCommand('du', ['-sb', repoPath], undefined, 6000)
  const val = Number(res.stdout.trim().split(/\s+/)[0] ?? 0)
  return Number.isFinite(val) ? val : 0
}

export async function scanWorkshopRepos(
  workshopDir = DEFAULT_WORKSHOP_DIR,
  manifestPath = DEFAULT_MANIFEST_PATH
): Promise<WorkshopRepoEntry[]> {
  const existing = new Map(readWorkshopManifest(manifestPath).map((r) => [r.path, r]))
  if (!existsSync(workshopDir)) return []

  const dirs = readdirSync(workshopDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(workshopDir, d.name, '.git')))
    .map((d) => ({ name: d.name, path: join(workshopDir, d.name) }))
    .sort((a, b) => a.name.localeCompare(b.name))

  const entries: WorkshopRepoEntry[] = []
  for (const dir of dirs) {
    const prev = existing.get(dir.path)
    const [originRes, upstreamRes, branchInfo, diskBytes] = await Promise.all([
      runNiceCommand('git', ['-C', dir.path, 'remote', 'get-url', 'origin'], undefined, 4000),
      runNiceCommand('git', ['-C', dir.path, 'remote', 'get-url', 'upstream'], undefined, 4000),
      detectRepoBranches(dir.path),
      readDuBytes(dir.path)
    ])
    const originUrl = sanitizeGitUrl(originRes.stdout)
    const upstreamUrl = upstreamRes.ok && upstreamRes.stdout.trim() ? sanitizeGitUrl(upstreamRes.stdout) : null
    const inferredMode: WorkshopSyncMode =
      originUrl.toLowerCase().includes('yamilogic') || upstreamUrl !== null || branchInfo.hasCustomBranch
        ? 'yami-fork'
        : 'upstream-track'

    entries.push({
      name: dir.name,
      path: dir.path,
      mode: prev?.mode ?? inferredMode,
      originUrl,
      upstreamUrl,
      defaultBranch: branchInfo.defaultBranch,
      customBranch: prev?.customBranch || branchInfo.customBranch,
      diskBytes,
      lastSyncedAt: prev?.lastSyncedAt ?? null,
      lastStatus: prev?.lastStatus ?? 'idle',
      conflictReport: prev?.conflictReport
    })
  }

  writeWorkshopManifest(entries, manifestPath)
  return entries
}

export async function discoverMissingUpstreams(
  workshopDir = DEFAULT_WORKSHOP_DIR,
  manifestPath = DEFAULT_MANIFEST_PATH,
  execFn = runNiceCommand
): Promise<WorkshopDiscoverResult> {
  const repos = await scanWorkshopRepos(workshopDir, manifestPath)
  let updated = 0
  const notes: string[] = []

  for (const repo of repos) {
    if (repo.upstreamUrl) continue
    const parsed = parseGithubOwnerRepo(repo.originUrl)
    if (!parsed) continue

    const res = await execFn('gh', ['api', `repos/${parsed.owner}/${parsed.repo}`, '--jq', '.parent.clone_url'], repo.path, 10_000)
    const candidate = sanitizeGitUrl(res.stdout)
    if (!res.ok || !candidate || candidate === 'null') continue

    const addRes = await execFn('git', ['-C', repo.path, 'remote', 'add', 'upstream', candidate], repo.path, 5000)
    if (addRes.ok) {
      repo.upstreamUrl = candidate
      repo.mode = 'yami-fork'
      updated++
      notes.push(`${repo.name}: added upstream ${candidate}`)
    } else {
      notes.push(`${repo.name}: failed to add upstream (${addRes.stderr || 'git error'})`)
    }
  }

  writeWorkshopManifest(repos, manifestPath)
  return { updated, repos, notes }
}

export function setWorkshopRepoMode(
  repoName: string,
  mode: WorkshopSyncMode,
  manifestPath = DEFAULT_MANIFEST_PATH
): WorkshopRepoEntry[] {
  const repos = readWorkshopManifest(manifestPath)
  const target = repos.find((r) => r.name === repoName || r.path === repoName)
  if (!target) throw new Error(`Workshop repo not found: ${repoName}`)
  target.mode = mode
  writeWorkshopManifest(repos, manifestPath)
  return repos
}
