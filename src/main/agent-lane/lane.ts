import { join } from 'node:path'
import { homedir } from 'node:os'
import { allGreen, checkChange, sha, type Change, type GateResult } from './gates'
import { git, realRun, type Run } from './git'
import type { LanePolicy } from './policy'

/** A slow check (typecheck, tests) run by the lane in the worktree; the agent never runs commands. */
export type Check = (worktree: string) => Promise<{ ok: boolean; detail: string; testCount?: number }>
export interface LaneDeps { repo: string; policy: LanePolicy; run?: Run; checks: { typecheck: Check; tests: Check }; baseTestCount: number; hashesBefore?: Record<string, string>; reviewer?: (diff: string) => Promise<{ ok: boolean; detail: string }> }
export interface LaneReport { branch: string; gates: GateResult[]; committed: string | null }

export const laneDir = (home = homedir()): string => join(home, '.cosmic', 'agent-lane', 'worktree')
const slugOf = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'task'

/** A new branch `agent/improve/<date>-<slug>` from main in its own worktree outside the repo folder. */
export async function prepareWorktree(repo: string, slug: string, dir = laneDir(), date = new Date().toISOString().slice(0, 10), run: Run = realRun): Promise<{ branch: string; dir: string }> {
  const branch = `agent/improve/${date}-${slugOf(slug)}`
  await git(['worktree', 'add', '-b', branch, dir, 'main'], repo, run)
  return { branch, dir }
}

/** Parses `git diff --cached --raw --numstat` output into changes. */
export function parseChanges(raw: string, numstat: string): Change[] {
  const nums = new Map(numstat.split('\n').filter(Boolean).map((l) => { const [a, d, ...p] = l.split('\t'); return [p.join('\t'), [a === '-' ? 0 : Number(a), d === '-' ? 0 : Number(d)] as const] }))
  return raw.split('\n').filter((l) => l.startsWith(':')).map((l) => {
    const [meta, ...paths] = l.split('\t'); const f = meta!.split(' ')
    const path = paths.at(-1)!; const [a, d] = nums.get(path) ?? [0, 0]
    return { path, status: f[4] ?? 'M', mode: f[1] ?? '100644', added: a, deleted: d }
  })
}

/** Stage what the agent changed, run every gate, and commit locally only if all are green. Never pushes or merges (git.ts cannot). */
export async function finishTask(worktree: string, branch: string, title: string, d: LaneDeps): Promise<LaneReport> {
  const run = d.run ?? realRun
  await git(['add', '-A'], worktree, run)
  const changes = parseChanges(await git(['diff', '--cached', '--raw', '-M'], worktree, run), await git(['diff', '--cached', '--numstat', '-M'], worktree, run))
  const diff = await git(['diff', '--cached', '-M'], worktree, run)
  const gates = checkChange(changes, diff, d.policy, d.hashesBefore ?? Object.fromEntries(d.policy.protectedFiles.map((f) => [f, sha(join(d.repo, f))])), worktree)
  const report = (committed: string | null): LaneReport => ({ branch, gates, committed })
  if (!allGreen(gates)) return report(null)
  const tc = await d.checks.typecheck(worktree); gates.push({ gate: 'typecheck', ok: tc.ok, detail: tc.detail })
  if (!tc.ok) return report(null)
  const ts = await d.checks.tests(worktree); gates.push({ gate: 'tests', ok: ts.ok, detail: ts.detail })
  if (ts.ok && ts.testCount !== undefined) gates.push({ gate: 'test-count', ok: ts.testCount >= d.baseTestCount, detail: `tests ${d.baseTestCount} → ${ts.testCount}` })
  if (!allGreen(gates)) return report(null)
  if (d.reviewer) { const rv = await d.reviewer(diff); gates.push({ gate: 'reviewer', ok: rv.ok, detail: rv.detail }); if (!rv.ok) return report(null) }
  const msg = `agent: ${title}\n\nGates: ${gates.map((g) => g.gate).join(', ')} (all passed)\nCommitted by the agent lane on ${branch}. Not merged: review and merge it yourself.`
  await git(['-c', 'user.name=Cosmic Agent Lane', '-c', 'user.email=lane@cosmic.local', 'commit', '-m', msg], worktree, run)
  const sha1 = (await git(['rev-parse', 'HEAD'], worktree, run)).trim()
  return report(sha1)
}
