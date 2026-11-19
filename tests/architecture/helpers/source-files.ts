import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

export const REPO_ROOT = resolve(__dirname, '../../..')
export const SRC_ROOT = join(REPO_ROOT, 'src')
export const TESTS_ROOT = join(REPO_ROOT, 'tests')

const SKIP_DIRS = new Set(['node_modules', 'dist', 'out', '.git', '_parked'])

export function walk(dir: string, accept: (name: string) => boolean): string[] {
  const out: string[] = []
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p, accept))
    else if (accept(name)) out.push(p)
  }
  return out
}

/** Same count as `wc -l` for files ending in a newline; +1 when the last line has none. */
export function countLines(text: string): number {
  if (text.length === 0) return 0
  const n = text.split('\n').length
  return text.endsWith('\n') ? n - 1 : n
}

export function posixRel(abs: string): string {
  return relative(REPO_ROOT, abs).split(sep).join('/')
}

export function readText(abs: string): string {
  return readFileSync(abs, 'utf8')
}

/**
 * A folder with an AGENTS.md is a feature module (outside code imports only its index). Containers that
 * only group modules (the collection roots and their group folders) are not modules, and the folders
 * inside a suite or card (main, shared, renderer, ...) are internal to it.
 */
export function isModuleDir(srcRoot: string, dir: string): boolean {
  const parts = relative(srcRoot, dir).split(sep)
  // All-Scrapping holds three sections: suites-collection (group/suite), the domains and website scrapers (one level), and world-leaders (data folders, never modules).
  if (parts[0] === 'All-Scrapping') return parts.length === (parts[1] === 'suites-collection' ? 4 : parts[1] === 'world-leaders' ? Infinity : 3)
  const depth: Record<string, number> = { 'cards-collection': 2, components: 2 }
  const wanted = depth[parts[0]]
  return wanted === undefined ? true : parts.length === wanted
}

/** Directories under src that contain an AGENTS.md and are feature modules. */
export function findModuleDirs(): string[] {
  return walk(SRC_ROOT, (n) => n === 'AGENTS.md')
    .map((p) => resolve(p, '..'))
    .filter((d) => isModuleDir(SRC_ROOT, d))
}

export const UPDATE_BASELINES = process.env.UPDATE_ARCH_BASELINE === '1'

export function writeJson(abs: string, value: unknown): void {
  writeFileSync(abs, JSON.stringify(value, null, 2) + '\n')
}
