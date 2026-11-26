import { existsSync, readdirSync, statSync } from 'node:fs'
import { safeDeleter } from '../../../security-scanner/cleanup/safe-delete'
import { homedir } from 'node:os'
import { extname, join } from 'node:path'
import type { CacheCleanResult, DownloadItem, GitRepoInfo, LaptopStorageReport, SafeCacheTarget, StorageEntry } from '../../shared/laptop'
import { out } from './health'

const HOME = homedir()
const CACHE_TTL_MS = 60_000
let cachedReport: LaptopStorageReport | null = null
let cachedRepos: { at: number; repos: GitRepoInfo[] } | null = null

export function invalidateStorageCache(): void {
  cachedReport = null
  cachedRepos = null
}

export const SAFE_CACHE_WHITELIST: ReadonlyArray<{ id: string; label: string; path: string }> = [
  { id: 'thumbnails', label: 'Desktop Thumbnails Cache', path: join(HOME, '.cache', 'thumbnails') },
  { id: 'npm-cache', label: 'npm Cache (_cacache)', path: join(HOME, '.npm', '_cacache') },
  { id: 'pip-cache', label: 'Python pip Cache', path: join(HOME, '.cache', 'pip') },
  { id: 'yarn-cache', label: 'Yarn Cache', path: join(HOME, '.cache', 'yarn') },
  { id: 'playwright-cache', label: 'Playwright Browsers Cache', path: join(HOME, '.cache', 'ms-playwright') }
]

const CONSUMER_CANDIDATES: ReadonlyArray<{ label: string; path: string; category: StorageEntry['category'] }> = [
  { label: 'Hermes Agent (~/.hermes)', path: join(HOME, '.hermes'), category: 'agent' },
  { label: 'OpenClaw (~/.openclaw)', path: join(HOME, '.openclaw'), category: 'agent' },
  { label: 'Ollama Models (~/.ollama)', path: join(HOME, '.ollama'), category: 'agent' },
  { label: 'Downloads (~/Downloads)', path: join(HOME, 'Downloads'), category: 'downloads' },
  { label: 'Desktop (~/Desktop)', path: join(HOME, 'Desktop'), category: 'workspace' },
  { label: 'Documents (~/Documents)', path: join(HOME, 'Documents'), category: 'workspace' },
  { label: 'Projects (~/Projects)', path: join(HOME, 'Projects'), category: 'workspace' },
  { label: 'User Cache (~/.cache)', path: join(HOME, '.cache'), category: 'cache' },
  { label: 'npm Cache (~/.npm)', path: join(HOME, '.npm'), category: 'cache' },
  { label: 'Local Share (~/.local/share)', path: join(HOME, '.local', 'share'), category: 'system' },
  { label: 'Config (~/.config)', path: join(HOME, '.config'), category: 'system' }
]

export async function duBytes(targetPath: string): Promise<number> {
  if (!existsSync(targetPath)) return 0
  const raw = await out('du', ['-sb', targetPath], 4000)
  const val = Number(raw.trim().split(/\s+/)[0] ?? 0)
  return Number.isFinite(val) ? val : 0
}

export function parseStorageDf(text: string): LaptopStorageReport['disks'] {
  return text
    .split('\n')
    .slice(1)
    .map((l) => l.trim().split(/\s+/))
    .filter((c) => c.length >= 6 && /^\/dev\//.test(c[0]!) && !/^\/snap/.test(c[5]!))
    .map((c) => ({
      fs: c[0]!,
      size: Number(c[1]) * 1024,
      used: Number(c[2]) * 1024,
      avail: Number(c[3]) * 1024,
      pct: Number(c[4]!.replace('%', '')),
      mount: c.slice(5).join(' ')
    }))
}

async function scanDownloads(): Promise<{ items: DownloadItem[]; totalBytes: number }> {
  const dir = join(HOME, 'Downloads')
  if (!existsSync(dir)) return { items: [], totalBytes: 0 }
  const totalBytes = await duBytes(dir)
  const items: DownloadItem[] = []
  try {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      try {
        const st = statSync(full)
        const bytes = st.isDirectory() ? await duBytes(full) : st.size
        items.push({
          name,
          path: full,
          bytes,
          ext: st.isDirectory() ? 'folder' : extname(name).replace('.', '') || 'file',
          modifiedAt: st.mtime.toISOString()
        })
      } catch { /* skip unreadable */ }
    }
  } catch { /* skip */ }
  items.sort((a, b) => b.bytes - a.bytes)
  return { items: items.slice(0, 30), totalBytes }
}

export function computeSafeToDelete(info: Pick<GitRepoInfo, 'dirtyCount' | 'aheadCount' | 'stashCount' | 'hasRemote'>): boolean {
  return info.dirtyCount === 0 && info.aheadCount === 0 && info.stashCount === 0 && info.hasRemote
}

export async function inspectGitRepo(repoPath: string): Promise<GitRepoInfo | null> {
  if (!existsSync(join(repoPath, '.git'))) return null
  const name = repoPath.split('/').pop() || repoPath
  const [bytes, branchRaw, statusRaw, remoteRaw, aheadRaw, stashRaw, commitRaw] = await Promise.all([
    duBytes(repoPath),
    out('git', ['-C', repoPath, 'rev-parse', '--abbrev-ref', 'HEAD'], 2000),
    out('git', ['-C', repoPath, 'status', '--porcelain'], 2000),
    out('git', ['-C', repoPath, 'remote', 'get-url', 'origin'], 2000),
    out('git', ['-C', repoPath, 'rev-list', '--count', '@{u}..HEAD'], 2000),
    out('git', ['-C', repoPath, 'stash', 'list'], 2000),
    out('git', ['-C', repoPath, 'log', '-1', '--format=%cI'], 2000)
  ])
  const dirtyCount = statusRaw.split('\n').filter((l) => l.trim().length > 0).length
  const remote = remoteRaw.trim().replace(/^(https?:\/\/)([^/@\s]+@)/i, '$1')
  const hasRemote = remote.length > 0
  let aheadCount = 0
  if (aheadRaw.trim() !== '') {
    const aheadParsed = Number(aheadRaw.trim())
    aheadCount = Number.isFinite(aheadParsed) ? aheadParsed : 0
  } else {
    const unpushedRaw = await out('git', ['-C', repoPath, 'rev-list', '--count', 'HEAD', '--not', '--remotes'], 2000)
    const unpushedParsed = Number(unpushedRaw.trim())
    aheadCount = Number.isFinite(unpushedParsed) && unpushedRaw.trim() !== '' ? unpushedParsed : 0
  }
  const stashCount = stashRaw.split('\n').filter((l) => l.trim().length > 0).length
  const lastCommitAt = commitRaw.trim() || null
  const safeToDelete = computeSafeToDelete({ dirtyCount, aheadCount, stashCount, hasRemote })

  return {
    name,
    path: repoPath,
    bytes,
    branch: branchRaw.trim() || 'HEAD',
    dirtyCount,
    remote,
    hasRemote,
    aheadCount,
    stashCount,
    lastCommitAt,
    safeToDelete
  }
}

export async function scanGitRepos(force = false, rootDir = HOME): Promise<GitRepoInfo[]> {
  if (!force && rootDir === HOME && cachedRepos && Date.now() - cachedRepos.at < CACHE_TTL_MS) {
    return cachedRepos.repos
  }
  const raw = await out('find', [rootDir, '-maxdepth', '4', '-name', '.git', '-not', '-path', '*/node_modules/*', '-not', '-path', '*/.cache/*'], 15_000)
  const gitDirs = raw.split('\n').map((s) => s.trim()).filter(Boolean)
  const repos: GitRepoInfo[] = []
  const BATCH_SIZE = 8
  for (let i = 0; i < gitDirs.length; i += BATCH_SIZE) {
    const chunk = gitDirs.slice(i, i + BATCH_SIZE)
    const results = await Promise.all(chunk.map((g) => inspectGitRepo(g.replace(/\/\.git$/, ''))))
    for (const r of results) {
      if (r) repos.push(r)
    }
  }
  const sorted = repos.sort((a, b) => b.bytes - a.bytes)
  if (rootDir === HOME) {
    cachedRepos = { at: Date.now(), repos: sorted }
  }
  return sorted
}

/** Reads whole-laptop disk usage, heavy space consumers, Downloads, Git repos, and cleanable caches. */
export async function readStorageAnalysis(force = false): Promise<LaptopStorageReport> {
  if (!force && cachedReport && Date.now() - cachedReport.at < CACHE_TTL_MS) {
    return cachedReport
  }
  const [dfRaw, consumersRaw, dl, repos, cachesRaw] = await Promise.all([
    out('df', ['-kP'], 3000),
    Promise.all(
      CONSUMER_CANDIDATES.filter((c) => existsSync(c.path)).map(async (c) => ({
        ...c,
        bytes: await duBytes(c.path)
      }))
    ),
    scanDownloads(),
    scanGitRepos(force),
    Promise.all(
      SAFE_CACHE_WHITELIST.filter((c) => existsSync(c.path)).map(async (c): Promise<SafeCacheTarget> => ({
        ...c,
        bytes: await duBytes(c.path)
      }))
    )
  ])
  const consumers = consumersRaw.filter((c) => c.bytes > 0).sort((a, b) => b.bytes - a.bytes)
  const caches = cachesRaw.filter((c) => c.bytes > 0).sort((a, b) => b.bytes - a.bytes)
  const report: LaptopStorageReport = {
    at: Date.now(),
    disks: parseStorageDf(dfRaw),
    consumers,
    downloads: dl.items,
    repos,
    caches,
    totalDownloadsBytes: dl.totalBytes,
    totalReposBytes: repos.reduce((s, r) => s + r.bytes, 0),
    totalCleanableBytes: caches.reduce((s, c) => s + c.bytes, 0)
  }
  cachedReport = report
  return report
}

/** Safely cleans only whitelisted disposable cache directories (never user repos or personal files). */
export async function cleanSafeCaches(targetIds?: string[]): Promise<CacheCleanResult> {
  const allowedById = new Map(SAFE_CACHE_WHITELIST.map((c) => [c.id, c]))
  const requested = targetIds && targetIds.length > 0 ? targetIds : SAFE_CACHE_WHITELIST.map((c) => c.id)
  const cleaned: CacheCleanResult['cleaned'] = []
  const rejected: string[] = []
  let totalFreedBytes = 0

  for (const id of requested) {
    const entry = allowedById.get(id)
    if (!entry) {
      rejected.push(id)
      continue
    }
    if (!existsSync(entry.path)) continue
    const before = await duBytes(entry.path)
    try {
      const out = safeDeleter().delete([entry.path], { mode: 'regenerable', reason: `safe cache clean: ${entry.id}`, by: 'card' })
      if (out.refused.length) { rejected.push(`${id} (${out.refused[0]!.why})`); continue }
      const freed = Math.max(0, before - (await duBytes(entry.path)))
      cleaned.push({ id: entry.id, path: entry.path, freedBytes: freed })
      totalFreedBytes += freed
    } catch {
      rejected.push(id)
    }
  }
  invalidateStorageCache()
  return { cleaned, rejected, totalFreedBytes }
}
