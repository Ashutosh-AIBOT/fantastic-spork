import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { CheckItem, CheckReport, LockDiff, RepoName, Version } from './types'

export interface ChecksDeps {
  name: RepoName
  /** The app's scanner and indicator feeds on one folder. */
  scan: (dir: string) => Promise<{ obfuscation: boolean; ioc: boolean; summary: string }>
  /** The isolated test run (sandbox_test_repo); optional: without it the check is a warning. */
  sandbox?: (dir: string) => Promise<{ ok: boolean; detail: string }>
  /** For the two catalogs: how many entries the new README parses to, and whether the parser fixtures pass. */
  index?: (dir: string) => { count: number; tests: boolean }
  /** How many entries the live catalog has now. */
  prevCount?: number
}
const hashOf = (dir: string): string | null => { const f = readdirSync(dir).find((n) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(n)); return f ? createHash('sha256').update(readFileSync(join(dir, f))).digest('hex') : null }
function lockOf(dir: string): Map<string, string> | null {
  const f = join(dir, 'package-lock.json'); if (!existsSync(f)) return null
  try { const j = JSON.parse(readFileSync(f, 'utf8')) as { packages?: Record<string, { version?: string }> }; return new Map(Object.entries(j.packages ?? {}).filter(([k]) => k).map(([k, v]) => [k, v.version ?? ''])) } catch { return null }
}
function packageJsons(dir: string, depth = 0): string[] {
  if (depth > 3) return []
  return readdirSync(dir).flatMap((n) => { if (n === 'node_modules' || n === '.git') return []; const p = join(dir, n); const s = statSync(p); return s.isDirectory() ? packageJsons(p, depth + 1) : n === 'package.json' ? [p] : [] })
}
/** The safety checks of one downloaded version against the one in use. Reads files only; nothing is run except the isolated sandbox test. */
export async function runChecks(dir: string, prev: Version | null, d: ChecksDeps): Promise<CheckReport> {
  const items: CheckItem[] = []; const add = (id: CheckItem['id'], status: CheckItem['status'], detail: string): void => { items.push({ id, status, detail }) }
  const now = hashOf(dir); const before = prev ? hashOf(prev.dir) : null; const licenseChanged = Boolean(prev) && now !== before
  add('license', !now || licenseChanged ? 'warn' : 'pass', !now ? 'No licence file found.' : licenseChanged ? 'The licence text changed since the version in use: read it and confirm before approving.' : 'Licence unchanged.')
  const a = lockOf(dir); const b = prev ? lockOf(prev.dir) : null
  const diff: LockDiff = { added: [], removed: [], changed: [] }
  if (a) { for (const [k, v] of a) { if (!b || !b.has(k)) diff.added.push(k); else if (b.get(k) !== v) diff.changed.push(k) } if (b) for (const k of b.keys()) if (!a.has(k)) diff.removed.push(k) }
  add('lockfile', !a ? (b ? 'warn' : 'pass') : diff.added.length || diff.changed.length ? 'warn' : 'pass', !a ? (b ? 'The earlier version had a lockfile and this one has none.' : 'No lockfile (nothing to compare).') : `${diff.added.length} added, ${diff.changed.length} changed, ${diff.removed.length} removed packages.`)
  const scripts = packageJsons(dir).filter((p) => { try { const s = (JSON.parse(readFileSync(p, 'utf8')) as { scripts?: Record<string, string> }).scripts ?? {}; return ['preinstall', 'install', 'postinstall'].some((k) => k in s) } catch { return false } })
  add('install-scripts', scripts.length ? 'warn' : 'pass', scripts.length ? `${scripts.length} package.json file(s) run a script at install time.` : 'No install-time scripts.')
  const s = await d.scan(dir)
  add('obfuscation', s.obfuscation ? 'fail' : 'pass', s.obfuscation ? s.summary : 'No hidden or obfuscated code found.'); add('ioc', s.ioc ? 'fail' : 'pass', s.ioc ? s.summary : 'No known bad indicators.')
  if (d.sandbox) { const r = await d.sandbox(dir); add('sandbox', r.ok ? 'pass' : 'fail', r.detail) } else add('sandbox', 'warn', 'The isolated test run was not available.')
  if (d.index) {
    const r = d.index(dir); const p = d.prevCount ?? 0; const bad = p > 0 && (r.count < p * 0.5 || r.count > p * 2)
    add('index-build', r.count === 0 || bad ? 'fail' : 'pass', `${r.count} entries${p ? ` (was ${p})` : ''}.`); add('index-tests', r.tests ? 'pass' : 'fail', r.tests ? 'Parser checks pass.' : 'Parser checks failed.')
  }
  return { ok: !items.some((i) => i.status === 'fail'), items, licenseChanged, lockfileDiff: diff }
}
