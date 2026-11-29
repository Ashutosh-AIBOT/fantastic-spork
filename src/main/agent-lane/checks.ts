import { execFile } from 'node:child_process'
import { existsSync, lstatSync, rmSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import type { Check } from './lane'

/**
 * The slow checks, run by the lane (never by the agent): typecheck and the full test run, nothing else. Never build, start, dev or
 * eslint (a malware loader was once found there). The checkout's node_modules is linked into the worktree only while a check runs,
 * so the agent, which edits before the checks, can never write through it.
 */
const exec = (cmd: string, args: string[], cwd: string, timeout: number): Promise<{ code: number; out: string }> => new Promise((resolve) => {
  execFile(cmd, args, { cwd, timeout, maxBuffer: 64_000_000, env: { ...process.env, CI: '1' } }, (err, stdout, stderr) => resolve({ code: err ? ((err as { code?: number }).code ?? 1) : 0, out: `${stdout}\n${stderr}` }))
})

async function withModules<T>(repo: string, worktree: string, fn: () => Promise<T>): Promise<T> {
  const link = join(worktree, 'node_modules')
  const made = !existsSync(link) && existsSync(join(repo, 'node_modules'))
  if (made) symlinkSync(join(repo, 'node_modules'), link, 'dir')
  try { return await fn() } finally { if (made) { try { if (lstatSync(link).isSymbolicLink()) rmSync(link) } catch { /* already gone */ } } }
}

export const testCountOf = (out: string): number | undefined => { const m = /Tests\s+(?:\d+ failed \| )?(\d+) passed/.exec(out); return m ? Number(m[1]) : undefined }

export const realChecks = (repo: string): { typecheck: Check; tests: Check } => ({
  typecheck: (wt) => withModules(repo, wt, async () => { const r = await exec('npm', ['run', 'typecheck'], wt, 10 * 60_000); return { ok: r.code === 0, detail: r.code === 0 ? 'typecheck passed' : r.out.split('\n').filter((l) => /error TS/.test(l)).slice(0, 5).join(' | ') || 'typecheck failed' } }),
  tests: (wt) => withModules(repo, wt, async () => { const r = await exec('npx', ['vitest', 'run'], wt, 20 * 60_000); const n = testCountOf(r.out); return { ok: r.code === 0, detail: r.code === 0 ? `${n ?? '?'} tests passed` : (r.out.split('\n').filter((l) => /FAIL|AssertionError/.test(l)).slice(0, 4).join(' | ') || 'tests failed'), testCount: n } })
})
