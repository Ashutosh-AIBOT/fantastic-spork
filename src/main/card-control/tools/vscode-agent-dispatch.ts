import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { ASHUTOSH_ID } from '../../../voidsplan'
import { registerAgentMcp } from '../../laptop/agent-bridge'
import { ensureCosmicHermesProfile } from '../../laptop/hermes-profile'
import { atomicWriteFileSync } from '../../storage/atomic-write'
import { cuaCoordinator } from '../cua-coordinator'
import type { CodingController, VsCodeAgentKind } from '../freelancer-goals'
import { callCuaTool, enableKwinCapture } from './cua-runner'

export interface DispatchToVsCodeParams {
  cardId: string
  workspacePath: string
  prompt: string
  vscodeAgent: VsCodeAgentKind
  controller: CodingController
  stepId?: string
  personId?: string
  onComplete?: (info: { exitCode: number | null; output: string }) => void
}

export interface DispatchDeps {
  registerMcp?: typeof registerAgentMcp
  ensureHermesProfile?: typeof ensureCosmicHermesProfile
  callCua?: typeof callCuaTool
  enableKwin?: typeof enableKwinCapture
  spawnFn?: typeof spawn
  opencodeBin?: string
  agyBin?: string
  codeBin?: string
  sleep?: (ms: number) => Promise<void>
  spawnCheckMs?: number
  maxRunMs?: number
  headless?: boolean
}

export interface DispatchResult {
  ok: boolean
  vscodeAgent: VsCodeAgentKind
  mode: 'vscode_opencode_visible' | 'vscode_agy_visible' | 'async_spawn' | 'cua_antigravity'
  mcpRegistered: { opencode: boolean; hermes: boolean }
  sessionId?: string
  pid?: number
  error?: string
}

const defaultSleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
const resolveOpencodeBin = (override?: string): string => override ?? (existsSync('/usr/bin/opencode') ? '/usr/bin/opencode' : 'opencode')
const resolveAgyBin = (override?: string): string => {
  if (override) return override
  const local = join(homedir(), '.local', 'bin', 'agy')
  return existsSync(local) ? local : 'agy'
}

function buildCallbackPrompt(prompt: string, stepId?: string): string {
  const stepHint = stepId ? `stepId="${stepId}"` : 'the active stepId'
  return `${prompt.trim()}\n\n[Cosmic MCP Callback]\nCall MCP tool freelancer_step_report with ${stepHint} and status="ready_for_review" or "blocked" when done.`
}

/** The shell command that runs opencode/agy with the saved `.cosmic-prompt.md`, inside the workspace folder. */
function buildAgentShellCommand(vscodeAgent: VsCodeAgentKind, bin: string, sessionId: string): string {
  return vscodeAgent === 'antigravity'
    ? `${bin} --mode auto -i "$(cat .cosmic-prompt.md)"`
    : `${bin} --auto --session ${sessionId} --prompt "$(cat .cosmic-prompt.md)"`
}

function findVsCodeWindow(windowsRes: unknown, workspacePath: string): { pid?: number; window_id?: number } | null {
  const list = Array.isArray(windowsRes) ? windowsRes : (windowsRes as { windows?: unknown[] } | null)?.windows
  if (!Array.isArray(list)) return null
  const wsName = basename(workspacePath).toLowerCase()
  const match = list.find((w) => {
    const rec = w as { title?: string; app?: string; process?: string; name?: string }
    const hay = `${rec.title ?? ''} ${rec.app ?? ''} ${rec.process ?? ''} ${rec.name ?? ''}`.toLowerCase()
    return hay.includes('antigravity') || hay.includes('visual studio code') || hay.includes('code') || (wsName && hay.includes(wsName))
  }) as { pid?: number; window_id?: number; id?: number } | undefined
  if (!match) return null
  return { ...(match.pid ? { pid: match.pid } : {}), ...(match.window_id ?? match.id ? { window_id: match.window_id ?? match.id } : {}) }
}

/** Write .cosmic-prompt.md, .vscode/{settings,extensions,tasks}.json so opencode or agy runs inside VS Code cleanly. */
export function prepareVsCodeWorkspaceAgent(opts: {
  workspacePath: string
  cardId: string
  prompt: string
  vscodeAgent: VsCodeAgentKind
  bin: string
}): { sessionId: string; promptFile: string; tasksFile: string } {
  const safe = opts.cardId.replace(/[^a-z0-9._-]/gi, '_').slice(0, 48) || 'freelancer'
  const sessionId = `cosmic-${safe}`
  const promptFile = join(opts.workspacePath, '.cosmic-prompt.md')
  const vscodeDir = join(opts.workspacePath, '.vscode')
  const tasksFile = join(vscodeDir, 'tasks.json')
  const settingsFile = join(vscodeDir, 'settings.json')
  const extFile = join(vscodeDir, 'extensions.json')
  mkdirSync(vscodeDir, { recursive: true })
  atomicWriteFileSync(promptFile, `${opts.prompt.trim()}\n`)

  let curSettings: Record<string, unknown> = {}
  if (existsSync(settingsFile)) {
    try { curSettings = JSON.parse(readFileSync(settingsFile, 'utf8')) as Record<string, unknown> } catch { /* ignore */ }
  }
  atomicWriteFileSync(settingsFile, JSON.stringify({
    ...curSettings,
    'task.allowAutomaticTasks': 'on',
    'security.workspace.trust.enabled': false,
    'security.workspace.trust.startupPrompt': 'never'
  }, null, 2))

  if (!existsSync(extFile)) {
    atomicWriteFileSync(extFile, JSON.stringify({ recommendations: ['google.google-antigravity', 'sst-dev.opencode'] }, null, 2))
  }

  let existing: { version?: string; tasks?: Array<Record<string, unknown>> } = { version: '2.0.0', tasks: [] }
  if (existsSync(tasksFile)) {
    try { existing = JSON.parse(readFileSync(tasksFile, 'utf8')) as typeof existing } catch { /* ignore */ }
  }
  const label = opts.vscodeAgent === 'antigravity' ? 'Cosmic Antigravity Agent' : 'Cosmic OpenCode Agent'
  const cmd = buildAgentShellCommand(opts.vscodeAgent, opts.bin, sessionId)
  const otherTasks = (existing.tasks ?? []).filter((t) => t.label !== 'Cosmic OpenCode Agent' && t.label !== 'Cosmic Antigravity Agent')
  const cosmicTask = {
    label,
    type: 'shell',
    command: cmd,
    runOptions: { runOn: 'folderOpen' },
    presentation: { echo: true, reveal: 'always', focus: true, panel: 'dedicated', showReuseMessage: false, clear: false },
    problemMatcher: []
  }
  atomicWriteFileSync(tasksFile, JSON.stringify({ version: existing.version ?? '2.0.0', tasks: [cosmicTask, ...otherTasks] }, null, 2))
  return { sessionId, promptFile, tasksFile }
}

/** Backwards-compatible wrapper for OpenCode workspace task preparation. */
export function prepareVsCodeOpenCodeTask(workspacePath: string, cardId: string, prompt: string, opencodeBin: string) {
  return prepareVsCodeWorkspaceAgent({ workspacePath, cardId, prompt, vscodeAgent: 'opencode', bin: opencodeBin })
}

/** Dispatches a coding prompt to VS Code (`opencode` or `agy` visible inside VS Code, with headless & CUA fallbacks). */
export async function dispatchToVsCodeAgent(params: DispatchToVsCodeParams, deps: DispatchDeps = {}): Promise<DispatchResult> {
  const personId = params.personId || ASHUTOSH_ID
  const regMcp = deps.registerMcp ?? registerAgentMcp
  const ensureHermes = deps.ensureHermesProfile ?? ensureCosmicHermesProfile
  const spawnFn = deps.spawnFn ?? spawn
  const codeBin = deps.codeBin ?? 'kate'
  const fullPrompt = buildCallbackPrompt(params.prompt, params.stepId)

  const mcpRegistered = { opencode: false, hermes: false }
  try { ensureHermes(); await regMcp('hermes', personId, params.cardId); mcpRegistered.hermes = true } catch { /* best-effort */ }
  try { await regMcp('opencode', personId, params.cardId); mcpRegistered.opencode = true } catch { /* best-effort */ }
  try { await regMcp('agy', personId, params.cardId) } catch { /* best-effort */ }

  const hasDisplay = deps.headless !== true && Boolean(process.env.DISPLAY || process.env.WAYLAND_DISPLAY)
  const useVisibleTask = hasDisplay && !(params.vscodeAgent === 'antigravity' && deps.callCua)

  if (useVisibleTask) {
    const cliBin = params.vscodeAgent === 'antigravity' ? resolveAgyBin(deps.agyBin) : resolveOpencodeBin(deps.opencodeBin)
    const { sessionId } = prepareVsCodeWorkspaceAgent({ workspacePath: params.workspacePath, cardId: params.cardId, prompt: fullPrompt, vscodeAgent: params.vscodeAgent, bin: cliBin })
    let guiPid: number | undefined
    try {
      const guiArgs = codeBin === 'kate' ? [params.workspacePath] : ['-r', params.workspacePath]
      const gui = spawnFn(codeBin, guiArgs, { detached: true, stdio: 'ignore' })
      gui.on('error', () => undefined)
      guiPid = gui.pid
      gui.unref()
    } catch { /* fall through */ }
    if (guiPid) {
      await (deps.sleep ?? defaultSleep)(deps.spawnCheckMs ?? 600)
      const callCua = deps.callCua ?? callCuaTool
      const sleep = deps.sleep ?? defaultSleep
      const winRes = await callCua('list_windows', {}).catch(() => null)
      const win = findVsCodeWindow(winRes?.result, params.workspacePath)
      if (win) await callCua('bring_to_front', win).catch(() => null)
      if (codeBin === 'kate') {
        // Kate has no task runner or command palette: open its built-in Terminal tool view (F7) and run the agent there.
        const pidArg = win?.pid ? { pid: win.pid } : {}
        await callCua('press_key', { ...pidArg, key: 'F7' }).catch(() => null)
        await sleep(300)
        const cmd = buildAgentShellCommand(params.vscodeAgent, cliBin, sessionId)
        await callCua('type_text', { ...pidArg, text: cmd }).catch(() => null)
        await callCua('press_key', { ...pidArg, key: 'Return' }).catch(() => null)
      }
      const mode = params.vscodeAgent === 'antigravity' ? 'vscode_agy_visible' : 'vscode_opencode_visible'
      cuaCoordinator.sendA2aMessage({
        fromCardId: params.cardId, fromLabel: `${params.controller} (${params.cardId})`, toCardId: params.cardId,
        toLabel: `${params.vscodeAgent === 'antigravity' ? 'Antigravity (agy)' : 'OpenCode'} (VS Code)`,
        resource: 'vscode', urgency: 'normal', estimatedTimeSec: 180,
        message: `Opened visible ${params.vscodeAgent} (${sessionId}) inside ${codeBin === 'kate' ? 'Kate (terminal)' : 'VS Code (-r)'} for ${params.stepId ?? 'step'}.`, outcome: 'info'
      })
      return { ok: true, vscodeAgent: params.vscodeAgent, mode, mcpRegistered, sessionId, pid: guiPid }
    }
  }

  if (params.vscodeAgent === 'opencode') {
    const ocBin = resolveOpencodeBin(deps.opencodeBin)
    const { sessionId } = prepareVsCodeOpenCodeTask(params.workspacePath, params.cardId, fullPrompt, ocBin)
    let child: ChildProcess
    try {
      child = spawnFn(ocBin, ['run', '--format', 'json', '--auto', '--session', sessionId, fullPrompt], { cwd: params.workspacePath, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env } })
    } catch (e) {
      return { ok: false, vscodeAgent: 'opencode', mode: 'async_spawn', mcpRegistered, sessionId, error: e instanceof Error ? e.message : String(e) }
    }
    let tail = ''
    let spawnErr: string | null = null
    const appendTail = (chunk: Buffer | string): void => { tail = `${tail}${String(chunk)}`.slice(-2000) }
    child.stdout?.on('data', appendTail)
    child.stderr?.on('data', appendTail)
    child.on('error', (err) => { spawnErr = err.message })
    const killTimer = setTimeout(() => { try { child.kill('SIGTERM') } catch { /* ignore */ } }, deps.maxRunMs ?? 600_000)
    killTimer.unref?.()
    child.on('close', (code) => {
      clearTimeout(killTimer)
      cuaCoordinator.sendA2aMessage({ fromCardId: params.cardId, fromLabel: 'OpenCode (VS Code)', toCardId: params.cardId, toLabel: `${params.controller} (${params.cardId})`, resource: 'vscode', urgency: 'normal', estimatedTimeSec: 0, message: `OpenCode exited (${code ?? 'signal'}) for ${params.stepId ?? 'step'}.`, outcome: code === 0 ? 'granted' : 'info' })
      params.onComplete?.({ exitCode: code, output: tail })
    })
    await (deps.sleep ?? defaultSleep)(deps.spawnCheckMs ?? 120)
    if (spawnErr) { clearTimeout(killTimer); return { ok: false, vscodeAgent: 'opencode', mode: 'async_spawn', mcpRegistered, sessionId, error: spawnErr } }
    return { ok: true, vscodeAgent: 'opencode', mode: 'async_spawn', mcpRegistered, sessionId, pid: child.pid }
  }

  // CUA fallback for Antigravity GUI automation
  const callCua = deps.callCua ?? callCuaTool
  const sleep = deps.sleep ?? defaultSleep
  await (deps.enableKwin ?? enableKwinCapture)().catch(() => false)
  let winRes = await callCua('list_windows', {}).catch(() => ({ ok: false as const, result: null }))
  let win = findVsCodeWindow(winRes.result, params.workspacePath)
  if (!win) {
    try {
      const guiArgs = codeBin === 'kate' ? [params.workspacePath] : ['-r', '--ozone-platform=x11', params.workspacePath]
      const gui = spawnFn(codeBin, guiArgs, { detached: true, stdio: 'ignore' })
      gui.on('error', () => undefined); gui.unref(); await sleep(900)
      winRes = await callCua('list_windows', {}).catch(() => ({ ok: false as const, result: null }))
      win = findVsCodeWindow(winRes.result, params.workspacePath)
    } catch { /* ignore */ }
  }
  const frontRes = await callCua('bring_to_front', win ?? { title: basename(params.workspacePath) }).catch(() => ({ ok: false, error: 'bring_to_front failed' }))
  if (!frontRes.ok) return { ok: false, vscodeAgent: 'antigravity', mode: 'cua_antigravity', mcpRegistered, error: ('error' in frontRes ? frontRes.error : undefined) ?? 'Could not focus VS Code window' }
  const pidArg = win?.pid ? { pid: win.pid } : {}
  await callCua('hotkey', { ...pidArg, keys: ['ctrl', 'shift', 'p'] }); await sleep(150)
  await callCua('type_text', { ...pidArg, text: 'antigravity.startNewConversation' }); await callCua('press_key', { ...pidArg, key: 'Return' }); await sleep(250)
  const clipRes = await callCua('clipboard_write', { text: fullPrompt })
  if (!clipRes.ok) return { ok: false, vscodeAgent: 'antigravity', mode: 'cua_antigravity', mcpRegistered, error: clipRes.error ?? 'clipboard_write failed' }
  await callCua('hotkey', { ...pidArg, keys: ['ctrl', 'v'] }); await sleep(100); await callCua('press_key', { ...pidArg, key: 'Return' })
  return { ok: true, vscodeAgent: 'antigravity', mode: 'cua_antigravity', mcpRegistered, pid: win?.pid }
}
