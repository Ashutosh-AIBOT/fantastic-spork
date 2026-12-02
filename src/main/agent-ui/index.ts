import { execFile, spawn } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'
import { IpcChannels } from '../../shared/ipc-contract'
import { handleInvoke } from '../ipc/handle'

export type AgentUi = 'hermes' | 'paperclip' | 'openclaw' | 'openfang' | 'code-server'
export const AGENT_URL: Record<AgentUi, string> = {
  hermes: 'http://127.0.0.1:9119/',
  paperclip: 'http://127.0.0.1:3100/',
  openclaw: 'http://127.0.0.1:18789/',
  openfang: 'http://127.0.0.1:4200/',
  'code-server': 'http://127.0.0.1:8080/'
}
/** Pinned Paperclip release (published 2026-11-06, over two weeks old when chosen). */
export const PAPERCLIP_VERSION = '2026.1106.0'

export interface AgentUiStatus { agent: AgentUi; up: boolean; installed: boolean; url: string; how: string }

/** A program on PATH, in ~/.local/bin or in an nvm Node's bin (the app's PATH often lacks the last two). */
export function findBin(name: string, env: NodeJS.ProcessEnv = process.env, home = homedir()): string | null {
  const dirs = [...(env.PATH ?? '').split(delimiter), join(home, '.local', 'bin')]
  try { const nvm = join(home, '.nvm', 'versions', 'node'); for (const v of readdirSync(nvm).sort().reverse()) dirs.push(join(nvm, v, 'bin')) } catch { /* no nvm */ }
  for (const d of dirs) if (d && existsSync(join(d, name))) return join(d, name)
  return null
}

const HOW: Record<AgentUi, string> = {
  hermes: 'hermes dashboard --host 127.0.0.1 --port 9119 --no-open',
  openclaw: 'systemctl --user start openclaw-gateway.service',
  openfang: 'openfang start',
  paperclip: 'paperclipai run',
  'code-server': 'code-server --bind-addr 127.0.0.1:8080'
}
const BIN: Record<AgentUi, string> = {
  hermes: 'hermes',
  openclaw: 'openclaw',
  openfang: 'openfang',
  paperclip: 'paperclipai',
  'code-server': 'code-server'
}
const INSTALL_HOW: Partial<Record<AgentUi, string>> = {
  paperclip: `npm install -g paperclipai@${PAPERCLIP_VERSION}   (then: paperclipai onboard)`,
  openfang: 'curl -fsSL https://openfang.sh/install | sh',
  'code-server': 'curl -fsSL https://code-server.dev/install.sh | sh'
}
const START_ARGS: Record<Exclude<AgentUi, 'openclaw'>, string[]> = {
  hermes: ['dashboard', '--host', '127.0.0.1', '--port', '9119', '--no-open'],
  openfang: ['start'],
  paperclip: ['run'],
  'code-server': ['--bind-addr', '127.0.0.1:8080']
}
const DISPLAY_NAME: Record<AgentUi, string> = {
  hermes: 'Hermes',
  openclaw: 'OpenClaw',
  openfang: 'OpenFang',
  paperclip: 'Paperclip',
  'code-server': 'VS Code (code-server)'
}

export async function agentUiStatus(agent: AgentUi, fetchFn: typeof fetch = fetch, find = findBin): Promise<AgentUiStatus> {
  let up = false
  try { await fetchFn(AGENT_URL[agent], { signal: AbortSignal.timeout(1500) }); up = true } catch { up = false }
  const installed = up || find(BIN[agent]) !== null
  return { agent, up, installed, url: AGENT_URL[agent], how: installed ? HOW[agent] : (INSTALL_HOW[agent] ?? HOW[agent]) }
}

/** Starts the agent's local web page on your click (127.0.0.1 only); it keeps running after the app closes. */
export async function startAgentUi(agent: AgentUi, find = findBin): Promise<string> {
  if (agent === 'openclaw') {
    await new Promise<void>((res, rej) => execFile('systemctl', ['--user', 'start', 'openclaw-gateway.service'], { timeout: 20_000 }, (e) => (e ? rej(e) : res())))
    return 'Starting OpenClaw…'
  }
  const bin = find(BIN[agent])
  if (!bin) throw new Error(agent === 'paperclip' ? `Paperclip is not installed. In a terminal: npm install -g paperclipai@${PAPERCLIP_VERSION} then paperclipai onboard` : `${DISPLAY_NAME[agent]} is not installed.`)
  const env = { ...process.env, PATH: [join(bin, '..'), process.env.PATH].filter(Boolean).join(delimiter) }
  spawn(bin, START_ARGS[agent], { detached: true, stdio: 'ignore', env }).unref()
  return `Starting ${DISPLAY_NAME[agent]}… (the first start can take a minute)`
}

const AGENTS: AgentUi[] = ['hermes', 'paperclip', 'openclaw', 'openfang', 'code-server']
const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

export function registerAgentUiIpc(): void {
  handleInvoke(IpcChannels.AgentUiStatus, async (q: { agent?: string }) => { try { if (!AGENTS.includes(q?.agent as AgentUi)) throw new Error('Unknown agent.'); return ok(await agentUiStatus(q!.agent as AgentUi)) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.AgentUiStart, async (q: { agent?: string }) => { try { if (!AGENTS.includes(q?.agent as AgentUi)) throw new Error('Unknown agent.'); return ok(await startAgentUi(q!.agent as AgentUi)) } catch (e) { return fail(e) } })
}
