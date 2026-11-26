import { existsSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'

/**
 * The real path of `p`: symlinks resolved, so a link can never point a delete at something protected.
 * A path that does not exist yet resolves through its nearest existing parent.
 */
export function realPath(p: string): string {
  const abs = resolve(p)
  if (existsSync(abs)) {
    try { return realpathSync(abs) } catch { return abs }
  }
  const parent = dirname(abs)
  return parent === abs ? abs : resolve(realPath(parent), relative(parent, abs))
}

/** Is `child` the same as `parent` or inside it? Both must already be real paths. */
export function isWithin(child: string, parent: string): boolean {
  if (child === parent) return true
  const rel = relative(parent, child)
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}

const SYSTEM_ROOTS = ['/bin', '/boot', '/dev', '/etc', '/lib', '/lib32', '/lib64', '/opt', '/proc', '/root', '/run', '/sbin', '/srv', '/sys', '/usr', '/var', 'C:\\Windows', 'C:\\Program Files', '/System', '/Library', '/Applications']

/**
 * Why a path may never be deleted no matter what anyone approves: the filesystem root, the home folder or one of its
 * direct children (Desktop, Downloads, .config…), a system folder or anything inside one. Null when none of these.
 */
export function forbiddenReason(target: string, home: string): string | null {
  const t = realPath(target)
  const h = realPath(home)
  if (t === resolve(sep) || dirname(t) === t) return 'the filesystem root'
  if (t === h) return 'the home folder'
  if (dirname(t) === h) return 'a top-level folder of home'
  if (isWithin(h, t)) return 'a folder that contains home'
  for (const root of SYSTEM_ROOTS) if (isWithin(t, root)) return `a system folder (${root})`
  return null
}
