import { execFile } from 'node:child_process'
import { finishTask, prepareWorktree, type LaneDeps, type LaneReport } from './lane'
import type { GateResult } from './gates'

/**
 * Stage G2: one ticket → the agent edits files in the worktree → the lane checks → on a failed gate the failures go back to the
 * agent, at most MAX_TRIES times → committed locally or dropped. The agent gets no shell, no git, no network: edit tools only.
 */
export const MAX_TRIES = 3
export type AgentEdit = (prompt: string, worktree: string) => Promise<void>
export interface Ticket { id: string; title: string; why: string; /** Measured evidence behind the ticket. */ evidence: string; allowedPaths: string[] }
export interface TaskOutcome { branch: string; tries: number; committed: string | null; lastGates: GateResult[] }

export const taskPrompt = (t: Ticket, previous?: GateResult[]): string => [
  `Ticket ${t.id}: ${t.title}`, `Why: ${t.why}`, `Evidence: ${t.evidence}`,
  `You may change only files under: ${t.allowedPaths.join(', ')}. Change as little as possible, and add or update a test for every source file you change.`,
  'You cannot run commands. When you are done, stop; the checks run automatically.',
  previous ? `The last try failed these checks, fix them:\n${previous.filter((g) => !g.ok).map((g) => `- ${g.gate}: ${g.detail}`).join('\n')}` : ''
].filter(Boolean).join('\n')

/** Claude Code, headless, edit tools only, in the worktree. Shell, web and git tools are not allowed; edits outside the worktree are not auto-approved. */
export const claudeEditArgs = (prompt: string): string[] => ['-p', '--output-format', 'json', '--max-turns', '25', '--permission-mode', 'acceptEdits', '--allowedTools', 'Read,Edit,Write,Glob,Grep', '--disallowedTools', 'Bash,WebFetch,WebSearch,NotebookEdit,Task', '--', prompt]
export const claudeEdit: AgentEdit = (prompt, worktree) => new Promise((resolve, reject) => {
  execFile('claude', claudeEditArgs(prompt), { cwd: worktree, timeout: 15 * 60_000, maxBuffer: 16_000_000 }, (err) => (err ? reject(err) : resolve()))
})

export async function runTask(t: Ticket, repo: string, edit: AgentEdit, deps: Omit<LaneDeps, 'repo'>, dir?: string): Promise<TaskOutcome> {
  const { branch, dir: wt } = await prepareWorktree(repo, t.title, dir, undefined, deps.run)
  let report: LaneReport = { branch, gates: [], committed: null }
  let tries = 0
  while (tries < MAX_TRIES && !report.committed) {
    tries++
    await edit(taskPrompt(t, tries > 1 ? report.gates : undefined), wt)
    report = await finishTask(wt, branch, `${t.id} ${t.title}`, { ...deps, repo })
  }
  return { branch, tries, committed: report.committed, lastGates: report.gates }
}
