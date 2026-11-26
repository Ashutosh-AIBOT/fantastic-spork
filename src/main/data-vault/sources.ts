import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, posix } from 'node:path'
import { refusedPath } from './guard'
import type { VaultItem } from './vault'

const EXCLUDED_SECURITY_DIRS = new Set(['quarantine', 'trash', 'cosmic-trash'])

function isExcludedSecuritySubpath(rel: string): boolean {
  const parts = rel.toLowerCase().split(/[\\/]+/)
  return parts.some((p) => EXCLUDED_SECURITY_DIRS.has(p))
}

function collectDir(
  rootDir: string,
  prefix: string,
  out: VaultItem[],
  skipped: Array<{ path: string; why: string }>,
  opts: { excludeSecurityDirs?: boolean } = {}
): void {
  if (!existsSync(rootDir)) return
  const walk = (absDir: string, relDir: string): void => {
    let entries: string[]
    try {
      entries = readdirSync(absDir)
    } catch {
      return
    }
    for (const name of entries) {
      const absPath = join(absDir, name)
      const relPath = relDir ? posix.join(relDir, name) : name
      const logicalPath = posix.join(prefix, relPath)

      if (opts.excludeSecurityDirs && isExcludedSecuritySubpath(relPath)) {
        skipped.push({ path: logicalPath, why: 'quarantine or trash directory is never backed up' })
        continue
      }

      const why = refusedPath(absPath) ?? refusedPath(logicalPath)
      if (why) {
        skipped.push({ path: logicalPath, why })
        continue
      }

      let st: ReturnType<typeof lstatSync>
      try {
        st = lstatSync(absPath)
      } catch {
        continue
      }
      if (st.isSymbolicLink()) {
        skipped.push({ path: logicalPath, why: 'symlinks are never followed into the vault' })
        continue
      }
      if (st.isDirectory()) {
        walk(absPath, relPath)
      } else if (st.isFile()) {
        out.push({ path: logicalPath, bytes: readFileSync(absPath) })
      }
    }
  }
  walk(rootDir, '')
}

function collectSingleFile(
  absPath: string,
  logicalPath: string,
  out: VaultItem[],
  skipped: Array<{ path: string; why: string }>
): void {
  if (!existsSync(absPath)) return
  const why = refusedPath(absPath) ?? refusedPath(logicalPath)
  if (why) {
    skipped.push({ path: logicalPath, why })
    return
  }
  try {
    const st = lstatSync(absPath)
    if (st.isFile() && !st.isSymbolicLink()) {
      out.push({ path: logicalPath, bytes: readFileSync(absPath) })
    }
  } catch {
    /* ignore unreadable */
  }
}

export interface CollectSourcesOptions {
  userDataDir?: string
  homeDir?: string
  extraDirs?: Array<{ dir: string; prefix: string }>
  exportAppLogs?: () => string
}

/**
 * Collects allowed card activity logs, card/people data, ~/.cosmic-security reports/allowlists
 * (excluding quarantine & trash), ~/.cosmic/morning-reports, and exported app logs.
 * Never reads any path refused by `refusedPath()` (.ssh, .env*, credentials, browser sessions).
 */
export function collectVaultItems(opts: CollectSourcesOptions): {
  items: VaultItem[]
  skipped: Array<{ path: string; why: string }>
} {
  const items: VaultItem[] = []
  const skipped: Array<{ path: string; why: string }> = []
  const homeDir = opts.homeDir ?? homedir()

  if (opts.userDataDir) {
    collectDir(join(opts.userDataDir, 'card-activity'), 'card-activity', items, skipped)
    collectSingleFile(join(opts.userDataDir, 'people.json'), 'people/people.json', items, skipped)
    collectSingleFile(join(opts.userDataDir, 'person-data.json'), 'people/person-data.json', items, skipped)
  }

  collectDir(join(homeDir, '.cosmic-security'), 'cosmic-security', items, skipped, {
    excludeSecurityDirs: true
  })
  collectDir(join(homeDir, '.cosmic', 'morning-reports'), 'morning-reports', items, skipped)

  if (opts.extraDirs) {
    for (const extra of opts.extraDirs) {
      collectDir(extra.dir, extra.prefix, items, skipped)
    }
  }

  if (opts.exportAppLogs) {
    try {
      const exported = opts.exportAppLogs()
      if (exported && exported.trim().length > 0) {
        items.push({ path: 'app-logs/cosmic.log', bytes: Buffer.from(exported, 'utf8') })
      }
    } catch {
      /* app logs optional */
    }
  }

  return { items, skipped }
}
