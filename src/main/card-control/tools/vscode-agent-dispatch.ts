import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { registerAgentMcp } from '../../laptop/agent-bridge'
import { ensureCosmicHermesProfile } from '../../laptop/hermes-profile'
import { atomicWriteFileSync } from '../../storage/atomic-write'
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
  mode: 'disabled'
  mcpRegistered: { opencode: boolean; hermes: boolean }
  sessionId?: string
  pid?: number
  error?: string
}

/** The shell command that would run opencode/agy with the saved `.cosmic-prompt.md`, inside the workspace folder. */
function buildAgentShellCommand(vscodeAgent: VsCodeAgentKind, bin: string, sessionId: string): string {
  return vscodeAgent === 'antigravity'
    ? `${bin} --mode auto -i "$(cat .cosmic-prompt.md)"`
    : `${bin} --auto --session ${sessionId} --prompt "$(cat .cosmic-prompt.md)"`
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

/**
 * Disabled: no editor (VS Code/Kate) is opened and no computer-use is driven for it anymore.
 * Handover and MCP messaging to the owning agent happen elsewhere (`executeHandoverAndDispatch`);
 * this call only reports that no editor was opened, so callers display that plainly.
 */
export async function dispatchToVsCodeAgent(params: DispatchToVsCodeParams, _deps: DispatchDeps = {}): Promise<DispatchResult> {
  return {
    ok: false,
    vscodeAgent: params.vscodeAgent,
    mode: 'disabled',
    mcpRegistered: { opencode: false, hermes: false },
    error: 'Opening an editor is disabled — the coding agent runs without a visible VS Code/Kate window.'
  }
}
