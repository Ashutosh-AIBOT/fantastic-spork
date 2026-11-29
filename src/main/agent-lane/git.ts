import { execFile } from 'node:child_process'

/**
 * The only way the lane talks to git. It can read, stage and commit inside a worktree, and add one; it has no way to
 * push, merge, rebase, reset, check out or delete a branch: those subcommands are refused here, whoever asks.
 */
const ALLOWED = new Set(['worktree', 'rev-parse', 'diff', 'add', 'commit', 'status', 'log', 'ls-files', 'show', 'for-each-ref', 'rev-list'])
const WORKTREE_OK = new Set(['add', 'list'])

export type Run = (args: string[], cwd: string) => Promise<{ code: number; stdout: string; stderr: string }>

export const realRun: Run = (args, cwd) => new Promise((resolve) => {
  execFile('git', args, { cwd, maxBuffer: 16_000_000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }, (err, stdout, stderr) => {
    resolve({ code: err ? ((err as { code?: number }).code ?? 1) : 0, stdout: String(stdout), stderr: String(stderr) })
  })
})

export function allowedGit(args: readonly string[]): string | null {
  const sub = args.find((a) => !a.startsWith('-') && !a.startsWith('user.') && !a.includes('='))
  if (!sub || !ALLOWED.has(sub)) return `git ${sub ?? ''} is not allowed in the agent lane`
  if (sub === 'worktree' && !WORKTREE_OK.has(args[args.indexOf('worktree') + 1] ?? '')) return 'only "git worktree add/list" is allowed in the agent lane'
  return null
}

export async function git(args: string[], cwd: string, run: Run = realRun): Promise<string> {
  const no = allowedGit(args)
  if (no) throw new Error(no)
  const r = await run(args, cwd)
  if (r.code !== 0) throw new Error(`git ${args[0]} failed: ${r.stderr.trim().slice(0, 300)}`)
  return r.stdout
}
