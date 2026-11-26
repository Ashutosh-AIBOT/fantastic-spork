import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { SafeDelete, safeDeleter } from '../../../security-scanner/cleanup/safe-delete'
import { assessRepoBackup, type AssessRepoOptions } from '../../../security-scanner/cleanup/advisor-v2'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import type {
  BackupCleanupPlan,
  BackupCleanupRequest,
  BackupCleanupResult,
  ReclaimableTarget
} from '../../shared/laptop'
import { out } from './health'
import {
  cleanSafeCaches,
  duBytes,
  inspectGitRepo,
  invalidateStorageCache,
  SAFE_CACHE_WHITELIST,
  scanGitRepos
} from './storage'

const execFileAsync = promisify(execFile)

export function parseHumanBytes(sizeStr: string): number {
  const match = sizeStr.trim().match(/^([\d.]+)\s*(B|kB|KB|KiB|MB|MiB|GB|GiB|TB|TiB)$/i)
  if (!match) return 0
  const num = Number(match[1])
  if (!Number.isFinite(num)) return 0
  const unit = match[2]!.toLowerCase()
  const mult =
    unit === 'b' ? 1
      : unit === 'kb' ? 1e3
        : unit === 'kib' ? 1024
          : unit === 'mb' ? 1e6
            : unit === 'mib' ? 1024 ** 2
              : unit === 'gb' ? 1e9
                : unit === 'gib' ? 1024 ** 3
                  : unit === 'tb' ? 1e12
                    : 1024 ** 4
  return Math.round(num * mult)
}

export function parseDockerSystemDf(raw: string): ReclaimableTarget[] {
  const targets: ReclaimableTarget[] = []
  for (const line of raw.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const [typeCol, reclaimCol] = trimmed.split('\t')
    if (!typeCol || !reclaimCol) continue
    const sizePart = reclaimCol.split('(')[0]?.trim() || ''
    const bytes = parseHumanBytes(sizePart)
    if (bytes <= 0) continue

    const lower = typeCol.toLowerCase()
    if (lower.includes('image')) {
      targets.push({
        id: 'docker-dangling',
        kind: 'docker-dangling',
        label: `Docker Dangling / Reclaimable Images (${sizePart})`,
        bytes,
        commandHint: 'docker image prune -f'
      })
    } else if (lower.includes('build cache')) {
      targets.push({
        id: 'docker-build-cache',
        kind: 'docker-build-cache',
        label: `Docker Build Cache (${sizePart})`,
        bytes,
        commandHint: 'docker builder prune -f'
      })
    }
  }
  return targets
}

export async function discoverReclaimableTargets(): Promise<ReclaimableTarget[]> {
  const [dockerRaw, pacmanBytes, safeCaches] = await Promise.all([
    out('docker', ['system', 'df', '--format', '{{.Type}}\t{{.Reclaimable}}'], 3500),
    existsSync('/var/cache/pacman/pkg') ? duBytes('/var/cache/pacman/pkg') : Promise.resolve(0),
    Promise.all(
      SAFE_CACHE_WHITELIST.filter((c) => existsSync(c.path)).map(async (c): Promise<ReclaimableTarget> => ({
        id: `safe-cache:${c.id}`,
        kind: 'safe-cache',
        label: c.label,
        bytes: await duBytes(c.path),
        commandHint: `rm -rf ${c.path}`
      }))
    )
  ])

  const targets: ReclaimableTarget[] = [...parseDockerSystemDf(dockerRaw)]
  if (pacmanBytes > 0) {
    targets.push({
      id: 'pacman-cache',
      kind: 'pacman-cache',
      label: 'Arch pacman Package Cache (/var/cache/pacman/pkg)',
      bytes: pacmanBytes,
      commandHint: 'sudo paccache -rk2',
      requiresElevation: true
    })
  }
  for (const c of safeCaches) {
    if (c.bytes > 0) targets.push(c)
  }
  return targets.sort((a, b) => b.bytes - a.bytes)
}

/**
 * Cleanup Advisor v2 on top of the quick check: every local branch must be on the remote and no env/key/data file may be
 * the only copy. Anything missing makes the repo not safe and says why.
 */
export async function withAdvisorV2<T extends { path: string; safeToDelete: boolean }>(repo: T, opts: AssessRepoOptions = {}): Promise<T & { backupMissing: string[] }> {
  const a = await assessRepoBackup(repo.path, opts)
  const backupMissing = a.backedUp === 'full' ? [] : a.missing
  return { ...repo, safeToDelete: repo.safeToDelete && backupMissing.length === 0, backupMissing }
}

export async function readBackupCleanupPlan(force = false): Promise<BackupCleanupPlan> {
  const [scanned, reclaimable] = await Promise.all([
    scanGitRepos(force),
    discoverReclaimableTargets()
  ])
  const repos = await Promise.all(scanned.map((r) => (r.safeToDelete ? withAdvisorV2(r) : r)))
  const safeRepos = repos.filter((r) => r.safeToDelete)
  return {
    at: Date.now(),
    repos,
    safeReposCount: safeRepos.length,
    reclaimable,
    totalSafeReposBytes: safeRepos.reduce((s, r) => s + r.bytes, 0),
    totalReclaimableBytes: reclaimable.reduce((s, t) => s + t.bytes, 0)
  }
}

export async function executeApprovedCleanup(
  req: BackupCleanupRequest,
  opts: { homeDir?: string; by?: string; deleter?: SafeDelete; advisor?: AssessRepoOptions } = {}
): Promise<BackupCleanupResult> {
  const homeRoot = resolve(opts.homeDir ?? homedir())
  const deleter = opts.deleter ?? (opts.homeDir ? new SafeDelete(homeRoot) : safeDeleter())
  const deletedRepos: BackupCleanupResult['deletedRepos'] = []
  const cleanedTargets: BackupCleanupResult['cleanedTargets'] = []
  const rejected: string[] = []
  let totalFreedBytes = 0

  for (const rawPath of req.approvedRepoPaths) {
    const absPath = resolve(rawPath)
    if (!absPath.startsWith(`${homeRoot}/`) || absPath === homeRoot) {
      rejected.push(rawPath)
      continue
    }
    const quick = await inspectGitRepo(absPath)
    const info = quick && quick.safeToDelete ? await withAdvisorV2(quick, opts.advisor) : null
    if (!info || !info.safeToDelete) {
      rejected.push(info?.backupMissing.length ? `${rawPath} (not fully backed up: ${info.backupMissing.join('; ')})` : rawPath)
      continue
    }
    const out = deleter.delete([absPath], { mode: 'trash', reason: 'backup-aware cleanup: fully backed up on GitHub', by: opts.by ?? 'card' })
    const trashed = out.trashed[0]
    if (trashed) {
      deletedRepos.push({ path: absPath, freedBytes: info.bytes, trashId: trashed.id })
      totalFreedBytes += info.bytes
    } else {
      rejected.push(`${rawPath} (${out.refused[0]?.why ?? 'not deleted'})`)
    }
  }

  for (const id of req.approvedTargetIds) {
    if (id.startsWith('safe-cache:')) {
      const cacheId = id.slice('safe-cache:'.length)
      const res = await cleanSafeCaches([cacheId])
      if (res.cleaned.length > 0) {
        const freed = res.totalFreedBytes
        cleanedTargets.push({ id, freedBytes: freed })
        totalFreedBytes += freed
      } else {
        rejected.push(id)
      }
      continue
    }

    if (id === 'docker-dangling' || id === 'docker-build-cache') {
      const args = id === 'docker-dangling' ? ['image', 'prune', '-f'] : ['builder', 'prune', '-f']
      try {
        const res = await execFileAsync('docker', args, { timeout: 20_000, maxBuffer: 2_000_000 })
        const match = res.stdout.match(/Total reclaimed space:\s*([^\n]+)/i)
        const freed = match ? parseHumanBytes(match[1]!) : 0
        cleanedTargets.push({ id, freedBytes: freed, note: match?.[0] })
        totalFreedBytes += freed
      } catch {
        rejected.push(id)
      }
      continue
    }

    if (id === 'pacman-cache') {
      try {
        const before = await duBytes('/var/cache/pacman/pkg')
        await execFileAsync('paccache', ['-rk2'], { timeout: 20_000, maxBuffer: 2_000_000 })
        const after = await duBytes('/var/cache/pacman/pkg')
        const freed = Math.max(0, before - after)
        cleanedTargets.push({ id, freedBytes: freed })
        totalFreedBytes += freed
      } catch {
        rejected.push(`${id} (requires sudo paccache -rk2)`)
      }
      continue
    }

    rejected.push(id)
  }

  if (deletedRepos.length > 0 || cleanedTargets.length > 0) {
    invalidateStorageCache()
  }

  return { deletedRepos, cleanedTargets, rejected, totalFreedBytes }
}
