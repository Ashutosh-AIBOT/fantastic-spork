import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkPath, type LanePolicy } from './policy'

/** One changed file as git reports it after staging: path, the file mode after the change (120000 = symlink), lines added/removed. */
export interface Change { path: string; status: string; mode: string; added: number; deleted: number }
export interface GateResult { gate: string; ok: boolean; detail: string }

const SECRETS = [/ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /nvapi-[A-Za-z0-9_-]{20,}/, /AKIA[0-9A-Z]{16}/, /xox[abprs]-[A-Za-z0-9-]{10,}/, /-----BEGIN (?:RSA |OPENSSH |EC |DSA )?PRIVATE KEY-----/, /sk-[A-Za-z0-9]{32,}/]
const SKIPS = /^\+.*(?:\b(?:it|test|describe)\.(?:skip|only|todo)\b|\bxit\(|\bxdescribe\()/m
const isTest = (p: string): boolean => /^tests\//.test(p) || /\.test\.[tj]sx?$/.test(p)
const isSource = (p: string): boolean => /^src\/.*\.(ts|tsx|css)$/.test(p) && !isTest(p)

export const sha = (file: string): string => (existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex') : '')

/** The fast, pure gates on what changed (the lane runs the slow ones, typecheck and tests, after these pass). */
export function checkChange(changes: readonly Change[], diff: string, policy: LanePolicy, hashesBefore: Record<string, string>, repo: string, testCount?: { before: number; after: number }): GateResult[] {
  const r: GateResult[] = []
  const g = (gate: string, ok: boolean, detail: string): number => r.push({ gate, ok, detail })
  g('files', changes.length > 0 && changes.length <= policy.limits.maxFiles, `${changes.length} file(s), at most ${policy.limits.maxFiles}`)
  const lines = changes.reduce((a, c) => a + c.added + c.deleted, 0)
  g('size', lines <= policy.limits.maxChangedLines, `${lines} changed line(s), at most ${policy.limits.maxChangedLines}`)
  const bad = changes.map((c) => checkPath(c.path, policy)).filter((v) => !v.ok).map((v) => (v as { reason: string }).reason)
  g('paths', bad.length === 0, bad.length ? bad.join('; ') : 'every path is inside the allowed areas')
  const links = changes.filter((c) => c.mode === '120000').map((c) => c.path)
  g('symlinks', links.length === 0, links.length ? `symlink not allowed: ${links.join(', ')}` : 'no symlinks')
  const touched = policy.protectedFiles.filter((f) => sha(join(repo, f)) !== (hashesBefore[f] ?? ''))
  g('protected', touched.length === 0, touched.length ? `protected file changed: ${touched.join(', ')}` : 'protected files unchanged')
  const added = diff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).join('\n')
  g('secrets', !SECRETS.some((re) => re.test(added)), SECRETS.some((re) => re.test(added)) ? 'the change contains something that looks like a secret' : 'no secrets in the change')
  const deletedTests = changes.filter((c) => isTest(c.path) && (c.status.startsWith('D') || c.status.startsWith('R')))
  g('tests-kept', !SKIPS.test(diff) && deletedTests.length === 0, SKIPS.test(diff) ? 'a test was skipped (.skip/.only/.todo)' : deletedTests.length ? `a test file was deleted or renamed: ${deletedTests.map((c) => c.path).join(', ')}` : 'no skipped or deleted tests')
  const src = changes.filter((c) => isSource(c.path)); const tst = changes.filter((c) => isTest(c.path) && !c.status.startsWith('D'))
  g('test-for-change', src.length === 0 || tst.length > 0, src.length && !tst.length ? 'changed source needs a changed or added test' : 'tests accompany the change')
  if (testCount) g('test-count', testCount.after >= testCount.before, `tests ${testCount.before} → ${testCount.after}`)
  return r
}

export const allGreen = (r: readonly GateResult[]): boolean => r.every((x) => x.ok)
