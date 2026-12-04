import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { lookup } from 'node:dns/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { browserReadPage } from '../research/browser-read'
import { cuaCoordinator } from './cua-coordinator'
import { readFreelancerGoals, updateGoalStep, type VsCodeAgentKind } from './freelancer-goals'
import { callCuaTool } from './tools/cua-runner'
import { dispatchToVsCodeAgent } from './tools/vscode-agent-dispatch'

const defaultExec = promisify(execFile)
export const SAFE_VERIFY_CMD = /^(npm\s+(test|run\s+(build|typecheck|lint))|npx\s+vitest\b|node\s+--test\b)/

export interface WatcherOpts {
  baseDir?: string
  intervalMs?: number
  verifyCommand?: string
  verifyUrl?: string
  vscodeAgent?: VsCodeAgentKind
  stepId?: string
  personId?: string
  deps?: WatcherDeps
}

export interface WatcherDeps {
  execFileAsync?: (file: string, args: string[], opts: Record<string, unknown>) => Promise<{ stdout: string; stderr: string }>
  callCua?: typeof callCuaTool
  browserRead?: typeof browserReadPage
  fetchFn?: typeof fetch
  dispatch?: typeof dispatchToVsCodeAgent
}

interface WatcherEntry { timer: ReturnType<typeof setInterval>; lastStamp: string; opts: WatcherOpts }
const watchers = new Map<string, WatcherEntry>()
const inFlight = new Set<string>()

async function workspaceFingerprint(ws: string, runExec: NonNullable<WatcherDeps['execFileAsync']>): Promise<string> {
  const mtime = existsSync(ws) ? String(statSync(ws).mtimeMs) : '0'
  try {
    const g = await runExec('git', ['status', '--porcelain'], { cwd: ws, timeout: 4000 })
    return `${mtime}|${g.stdout.trim()}`
  } catch { return mtime }
}

export async function verifyTargetUrl(urlStr: string, deps: WatcherDeps = {}): Promise<boolean> {
  let u: URL
  try { u = new URL(urlStr); if (u.protocol !== 'http:' && u.protocol !== 'https:') return false } catch { return false }
  const callCua = deps.callCua ?? callCuaTool
  const prep = await callCua('browser_prepare', {}).catch(() => null)
  if (prep?.ok) {
    const nav = await callCua('browser_navigate', { url: u.href }).catch(() => null)
    if (nav?.ok) return true
  }
  const isLocal = u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '::1'
  if (isLocal) {
    try {
      const res = await (deps.fetchFn ?? fetch)(u.href, { signal: AbortSignal.timeout(5000) })
      return res.ok
    } catch { return false }
  }
  try {
    const read = deps.browserRead ?? ((url: string) => browserReadPage(url, { resolve: async (h) => (await lookup(h, { all: true })).map((x) => x.address) }))
    await read(u.href, { resolve: async (h) => (await lookup(h, { all: true })).map((x) => x.address) })
    return true
  } catch { return false }
}

/** Runs one Watch-and-Review cycle: tests + verifyUrl + real PNG screenshot -> advance or re-dispatch fix. */
export async function reviewFreelancerStep(
  cardId: string,
  opts: WatcherOpts & { force?: boolean } = {}
): Promise<{ reviewed: boolean; status?: string; testsOk?: boolean; browserOk?: boolean; screenshotPath?: string }> {
  if (inFlight.has(cardId)) return { reviewed: false }
  inFlight.add(cardId)
  try {
    const state = readFreelancerGoals(cardId, opts.baseDir)
    if (!state || state.completionPercent === 100) {
      stopFreelancerWatcher(cardId)
      if (state?.completionPercent === 100) cuaCoordinator.finishSession(cardId)
      return { reviewed: false }
    }
    const step = (opts.stepId ? state.steps.find((s) => s.id === opts.stepId) : undefined)
      ?? state.steps.find((s) => s.status === 'ready_for_review' || s.status === 'in_progress' || s.status === 'needs_fix')
      ?? state.steps.find((s) => s.status === 'pending')
    if (!step) return { reviewed: false }

    const runExec = opts.deps?.execFileAsync ?? (defaultExec as NonNullable<WatcherDeps['execFileAsync']>)
    const entry = watchers.get(cardId)
    const stamp = await workspaceFingerprint(state.workspacePath, runExec)
    if (!opts.force && step.status !== 'ready_for_review' && entry && entry.lastStamp === stamp) {
      return { reviewed: false }
    }
    if (entry) entry.lastStamp = stamp

    const vCmd = (opts.verifyCommand ?? state.verifyCommand ?? '').trim()
    const vUrl = (opts.verifyUrl ?? state.verifyUrl ?? '').trim()
    if (!vCmd && !vUrl && step.status !== 'ready_for_review') return { reviewed: false }
    let testsOk = true
    let testOut = ''
    if (vCmd) {
      if (!SAFE_VERIFY_CMD.test(vCmd)) { testsOk = false; testOut = 'Unsafe verifyCommand blocked' }
      else {
        const [bin, ...rest] = vCmd.split(/\s+/)
        try {
          const r = await runExec(bin!, rest, { cwd: state.workspacePath, timeout: 120_000 })
          testOut = (r.stdout || r.stderr).slice(-800)
        } catch (e) {
          testsOk = false
          testOut = e instanceof Error ? e.message.slice(-800) : String(e)
        }
      }
    }

    const shotDir = join(state.requirementsDir, '..', 'screenshots')
    mkdirSync(shotDir, { recursive: true })
    const screenshotPath = join(shotDir, `${step.id}.png`)
    const callCua = opts.deps?.callCua ?? callCuaTool
    const urlOk = vUrl ? await verifyTargetUrl(vUrl, opts.deps) : true
    const cap = await callCua('get_desktop_state', { screenshot_out_file: screenshotPath }).catch(() => null)
    const browserOk = vUrl ? (urlOk && Boolean(cap?.ok)) : true

    if (!testsOk || !browserOk) {
      const reason = [!testsOk ? `Tests failed: ${testOut}` : '', !browserOk ? `Browser verify failed for ${vUrl}` : ''].filter(Boolean).join(' | ')
      updateGoalStep(cardId, step.id, 'needs_fix', reason, { testsOk, browserOk, screenshotPath, summary: 'needs_fix' }, opts.baseDir)
      const agent = opts.vscodeAgent ?? state.vscodeAgent ?? 'opencode'
      const dispatch = opts.deps?.dispatch ?? dispatchToVsCodeAgent
      await dispatch({
        cardId, workspacePath: state.workspacePath, vscodeAgent: agent, controller: state.activeController, stepId: step.id, personId: opts.personId,
        prompt: `Fix failing verification for "${step.title}" (${step.id}):\n${reason}\nRe-run checks and call freelancer_step_report when fixed.`
      }).catch(() => undefined)
      return { reviewed: true, status: 'needs_fix', testsOk, browserOk, screenshotPath }
    }

    const doneState = updateGoalStep(cardId, step.id, 'done', testOut || 'Verified by watcher', { testsOk, browserOk, screenshotPath, summary: 'done' }, opts.baseDir)
    const nextPending = doneState.steps.find((s) => s.status === 'pending')
    if (doneState.completionPercent === 100) {
      stopFreelancerWatcher(cardId)
      cuaCoordinator.finishSession(cardId)
    } else if (nextPending) {
      updateGoalStep(cardId, nextPending.id, 'in_progress', undefined, undefined, opts.baseDir)
    }
    return { reviewed: true, status: 'done', testsOk, browserOk, screenshotPath }
  } finally {
    inFlight.delete(cardId)
  }
}

export function startFreelancerWatcher(cardId: string, opts: WatcherOpts = {}): void {
  const existing = watchers.get(cardId)
  if (existing) { existing.opts = { ...existing.opts, ...opts }; return }
  const timer = setInterval(() => { void reviewFreelancerStep(cardId, watchers.get(cardId)?.opts ?? opts) }, opts.intervalMs ?? 15_000)
  if (typeof timer.unref === 'function') timer.unref()
  watchers.set(cardId, { timer, lastStamp: '', opts })
}

export function stopFreelancerWatcher(cardId: string): void {
  const w = watchers.get(cardId)
  if (!w) return
  clearInterval(w.timer)
  watchers.delete(cardId)
}

export async function wakeWatcher(cardId: string, opts: WatcherOpts = {}): Promise<ReturnType<typeof reviewFreelancerStep>> {
  const existing = watchers.get(cardId)
  const merged = { ...(existing?.opts ?? {}), ...opts, force: true }
  return reviewFreelancerStep(cardId, merged)
}

export const getWatcherStatus = (cardId: string): { active: boolean } => ({ active: watchers.has(cardId) })
