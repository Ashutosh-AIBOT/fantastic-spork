import { existsSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { LaptopStorageReport, SafeCacheTarget } from '../../../shared/laptop'
import type { Run } from './common'

type Obj = Record<string, unknown>

export function parseDarwinDisks(dfOut: string): LaptopStorageReport['disks'] {
  const disks: LaptopStorageReport['disks'] = []
  for (const line of dfOut.split('\n').slice(1)) {
    const cols = line.trim().split(/\s+/)
    if (cols.length < 6) continue
    const fs = cols[0]!
    const sizeKb = Number(cols[1])
    const usedKb = Number(cols[2])
    const availKb = Number(cols[3])
    const pct = Number((cols[4] ?? '0').replace('%', ''))
    const mount = cols.slice(5).join(' ')
    if (!Number.isFinite(sizeKb) || sizeKb <= 0) continue
    if (mount.startsWith('/System/Volumes/') && mount !== '/System/Volumes/Data') continue
    disks.push({
      fs,
      mount,
      size: sizeKb * 1024,
      used: usedKb * 1024,
      avail: availKb * 1024,
      pct: Number.isFinite(pct) ? pct : 0
    })
  }
  return disks
}

export function parseWindowsDisks(raw: Obj): LaptopStorageReport['disks'] {
  const rawList = Array.isArray(raw.disks) ? (raw.disks as Obj[]) : raw.disks && typeof raw.disks === 'object' ? [raw.disks as Obj] : []
  const disks: LaptopStorageReport['disks'] = []
  for (const d of rawList) {
    const size = Number(d.Size ?? 0)
    const avail = Number(d.FreeSpace ?? 0)
    if (!Number.isFinite(size) || size <= 0) continue
    const used = Math.max(0, size - avail)
    const mount = String(d.DeviceID ?? '?')
    disks.push({
      fs: mount,
      mount,
      size,
      used,
      avail,
      pct: Math.round((used / size) * 100)
    })
  }
  return disks
}

function safeDirBytes(target: string): number {
  if (!existsSync(target)) return 0
  let total = 0
  const walk = (dir: string, depth: number): void => {
    if (depth > 4) return
    try {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name)
        try {
          const st = statSync(full)
          if (st.isFile()) total += st.size
          else if (st.isDirectory()) walk(full, depth + 1)
        } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
  }
  walk(target, 0)
  return total
}

export function macOsCacheTargets(homeDir = homedir()): Array<{ id: string; label: string; path: string }> {
  return [
    { id: 'npm-cache', label: 'npm Cache (_cacache)', path: join(homeDir, '.npm', '_cacache') },
    { id: 'pip-cache', label: 'Python pip Cache', path: join(homeDir, 'Library', 'Caches', 'pip') },
    { id: 'yarn-cache', label: 'Yarn Cache', path: join(homeDir, 'Library', 'Caches', 'Yarn') },
    { id: 'playwright-cache', label: 'Playwright Browsers Cache', path: join(homeDir, 'Library', 'Caches', 'ms-playwright') }
  ]
}

export function windowsCacheTargets(
  homeDir = homedir(),
  localAppData = process.env.LOCALAPPDATA ?? join(homeDir, 'AppData', 'Local')
): Array<{ id: string; label: string; path: string }> {
  return [
    { id: 'npm-cache', label: 'npm Cache', path: join(localAppData, 'npm-cache') },
    { id: 'pip-cache', label: 'Python pip Cache', path: join(localAppData, 'pip', 'Cache') },
    { id: 'playwright-cache', label: 'Playwright Browsers Cache', path: join(localAppData, 'ms-playwright') }
  ]
}

function buildCacheTargets(defs: Array<{ id: string; label: string; path: string }>): SafeCacheTarget[] {
  return defs.map((c) => {
    const exists = existsSync(c.path)
    return { id: c.id, label: c.label, path: c.path, exists, bytes: exists ? safeDirBytes(c.path) : 0 }
  })
}

export async function readStorageDarwin(run: Run, homeDir = homedir()): Promise<LaptopStorageReport> {
  const dfOut = await run('df', ['-kP'])
  const caches = buildCacheTargets(macOsCacheTargets(homeDir))
  return {
    at: Date.now(),
    disks: parseDarwinDisks(dfOut),
    consumers: [],
    downloads: [],
    repos: [],
    caches,
    totalDownloadsBytes: 0,
    totalReposBytes: 0,
    totalCleanableBytes: caches.reduce((sum, c) => sum + c.bytes, 0)
  }
}

export function readStorageWindows(rawProbe: Obj, homeDir = homedir(), localAppData?: string): LaptopStorageReport {
  const caches = buildCacheTargets(windowsCacheTargets(homeDir, localAppData))
  return {
    at: Date.now(),
    disks: parseWindowsDisks(rawProbe),
    consumers: [],
    downloads: [],
    repos: [],
    caches,
    totalDownloadsBytes: 0,
    totalReposBytes: 0,
    totalCleanableBytes: caches.reduce((sum, c) => sum + c.bytes, 0)
  }
}
