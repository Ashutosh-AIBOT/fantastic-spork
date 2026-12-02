import { askHermes } from './hermes'
import { execFile } from 'node:child_process'
import { existsSync, promises as fs } from 'node:fs'
import { mcpScriptPath } from './mcp-connect'
import type { CardLevelId } from '../../shared/card-levels'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { AgentBridgeStatus } from '../../shared/laptop'
import { ASHUTOSH_ID } from '../../voidsplan'
import { getPersonBrief, getPersonDataStore } from '../people'
import { logAgentChatActivity } from '../card-activity'
import { profileHomeCardId } from '../../shared/profile-home'
import { resolvePersonSlug } from '../../shared/person-cards'
import { out, parsePorts } from './health'
import { atomicWriteFile } from '../storage/atomic-write'
import { deskLayer } from '../knowledge-desk'
import { buildLayers, contextPreamble, writeLayerFiles } from './context-layers'

const home = homedir()
const localDate = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const HERMES_USER_MD = join(home, '.hermes', 'USER.md')
const OPENCLAW_USER_MD = join(home, '.openclaw', 'workspace', 'USER.md')
const HERMES_CONFIG = join(home, '.hermes', 'config.yaml')
const OPENCLAW_CONFIG = join(home, '.openclaw', 'openclaw.json')
const MCP_SCRIPT = mcpScriptPath()

/** The cosmic-card tools AGY and Claude Code may call in a chat: reads only. Anything that writes, deletes, runs scans or uses keys stays refused (headless mode cannot ask, so it is denied). */
export const AGY_READ_TOOLS = ['get_card', 'get_project_card', 'get_summary', 'get_card_chat_history', 'list_card_activity', 'list_card_entries', 'list_card_schedules', 'list_cards_in_scope', 'list_profile_projects', 'get_profile_project', 'list_card_types', 'ask_card_agent', 'read_card_activity', 'read_card_logs', 'read_activity_combined', 'read_logs', 'search_knowledge', 'knowledge_query', 'get_laptop_health', 'get_laptop_storage', 'get_laptop_security', 'get_morning_report', 'get_agent_bridge_status', 'list_answer_modes', 'get_host_info'] as const
/**
 * One turn with Claude Code, like Hermes and OpenClaw: its non-interactive mode (`claude -p`), run in the home
 * folder (not inside any repo), at most 8 steps, JSON out. In this mode anything that needs a permission (editing
 * files, shell commands) is refused, so a chat can read and use its MCP tools (the card's cosmic-card) but never
 * change the laptop. The message goes after `--`, so it can never be read as an option.
 */
export function askClaudeCode(message: string, run: typeof execFile = execFile): Promise<string> {
  return new Promise((resolve, reject) => {
    run('claude', ['-p', '--output-format', 'json', '--max-turns', '8', '--allowedTools', AGY_READ_TOOLS.map((t) => `mcp__cosmic-card__${t}`).join(','), '--', message], { cwd: home, timeout: 180_000, maxBuffer: 8_000_000, env: { ...process.env, CLAUDE_CODE_ENTRYPOINT: 'cosmic-xomni' } }, (err, stdout) => {
      const text = String(stdout ?? '')
      try {
        const j = JSON.parse(text) as { result?: string; is_error?: boolean; subtype?: string }
        if (j.result?.trim()) return resolve(j.result.trim())
        return reject(new Error(j.subtype ? `Claude Code stopped (${j.subtype})` : 'Claude Code gave no answer'))
      } catch { return err ? reject(err) : resolve(text.trim() || 'Claude Code gave no answer') }
    })
  })
}

const agySettings = (): string => JSON.stringify({ permissions: { allow: AGY_READ_TOOLS.map((t) => `mcp(cosmic-card/${t})`) } })

/**
 * One turn with AGY (Antigravity CLI): `agy --print` in the home folder, JSON out. A headless run cannot ask for permission,
 * so only the card's read tools are allowed (this turn only, nothing saved); editing files, shell commands and every write
 * tool are refused: a chat can answer but never change the laptop. The prompt is attached to `--print=` so it can never be read as an option.
 */
export function askAgy(message: string, run: typeof execFile = execFile): Promise<string> {
  return new Promise((resolve, reject) => {
    run('agy', ['--output-format', 'json', `--settings=${agySettings()}`, `--print=${message}`], { cwd: home, timeout: 180_000, maxBuffer: 8_000_000 }, (err, stdout) => {
      const text = String(stdout ?? '')
      try {
        const j = JSON.parse(text.slice(text.indexOf('{'))) as { response?: string; status?: string; denied_actions?: Array<{ action?: string; display_name?: string }> }
        if (j.response?.trim()) return resolve(j.response.trim())
        if (j.denied_actions?.length) return reject(new Error(`AGY needed something that is not allowed in chat (${j.denied_actions.map((d) => d.display_name ?? d.action).join(', ')}); ask again without it`))
        return reject(new Error(j.status ? `AGY stopped (${j.status})` : 'AGY gave no answer'))
      } catch { return err ? reject(err) : resolve(text.trim() || 'AGY gave no answer') }
    })
  })
}

interface BridgeState { hermesConnected: boolean; openclawConnected: boolean; lastSyncedAt: string | null }
let state: BridgeState = { hermesConnected: true, openclawConnected: true, lastSyncedAt: null }

/** Check which agent ports are open. */
async function checkPorts(): Promise<{ hermesOnline: boolean; openclawOnline: boolean }> {
  try {
    const ss = await out('ss', ['-ltnpH'], 3000)
    const ports = new Set(parsePorts(ss).map((p) => p.port))
    return { hermesOnline: ports.has(9119), openclawOnline: ports.has(18789) }
  } catch {
    return { hermesOnline: false, openclawOnline: false }
  }
}

/** Check if MCP server is registered in OpenClaw and Hermes configs. */
async function checkMcpStatus(): Promise<{ openclawRegistered: boolean; hermesRegistered: boolean; scriptPath: string }> {
  let openclawRegistered = false
  let hermesRegistered = false
  try {
    if (existsSync(OPENCLAW_CONFIG)) {
      const txt = await fs.readFile(OPENCLAW_CONFIG, 'utf8')
      openclawRegistered = txt.includes('cosmic-card')
    }
  } catch { /* ignore */ }
  try {
    if (existsSync(HERMES_CONFIG)) {
      const txt = await fs.readFile(HERMES_CONFIG, 'utf8')
      hermesRegistered = txt.includes('cosmic_card')
    }
  } catch { /* ignore */ }
  return { openclawRegistered, hermesRegistered, scriptPath: MCP_SCRIPT }
}

/** Register Cosmic Card MCP server into OpenClaw or Hermes for a specific person profile. */
export async function registerAgentMcp(agent: 'openclaw' | 'hermes', personId = ASHUTOSH_ID): Promise<AgentBridgeStatus> {
  if (agent === 'openclaw') {
    try {
      await out('openclaw', ['mcp', 'set', 'cosmic-card', JSON.stringify({ command: 'node', args: [MCP_SCRIPT, personId, '--agent', 'openclaw'] })], 15000)
    } catch { /* fallback */ }
  } else if (agent === 'hermes' && existsSync(join(home, '.hermes'))) {
    try {
      const cfg = existsSync(HERMES_CONFIG) ? await fs.readFile(HERMES_CONFIG, 'utf8') : ''
      const snippet = `\nmcp_servers:\n  cosmic_card:\n    command: node\n    args:\n      - ${MCP_SCRIPT}\n      - ${personId}\n      - --agent\n      - hermes\n`
      if (!cfg.includes('cosmic_card')) {
        await fs.appendFile(HERMES_CONFIG, snippet, 'utf8')
      }
    } catch { /* ignore */ }
  }
  return getAgentBridgeStatus(personId)
}

/** Query OpenClaw or Hermes directly from Xomni and store conversation in the Card. */
export interface EngineCardScope { cardId: string; level: CardLevelId | 'app'; label: string }

/** The scope line every OpenClaw/Hermes turn starts with (P14): which card is asking, and that only its own subtree counts. */
export const scopedEngineMessage = (message: string, card?: EngineCardScope): string =>
  card ? `[Cosmic card "${card.label}" (${card.level}, id ${card.cardId}). Answer only about this card and the cards inside it; use the cosmic-card MCP tools for its data.]\n${message}` : message

export async function askAgentEngine(engine: 'openclaw' | 'hermes' | 'claude' | 'agy', rawMessage: string, personId = ASHUTOSH_ID, card?: EngineCardScope, history?: string): Promise<string> {
  // The agent sees the answer style, the context layers and the chat so far; the log keeps only the question itself.
  const layers = buildLayers({ brief: await getPersonBrief(personId).catch(() => ''), date: localDate(), desk: deskLayer(personId, rawMessage) })
  try { writeLayerFiles(layers) } catch { /* the files are a convenience for agents that read files */ }
  const message = `${contextPreamble(layers)}\n\n${scopedEngineMessage(history ? `${history.slice(0, 9000)}\n\nNew question: ${rawMessage}` : rawMessage, card)}`
  let reply = ''
  if (engine === 'openclaw') {
    try {
      const raw = await out('openclaw', ['agent', '--agent', 'main', '--message', message, '--json'], 60000)
      const parsed = JSON.parse(raw) as { result?: { terminalReply?: { text?: string }; payloads?: Array<{ text?: string }>; finalAssistantVisibleText?: string } }
      reply = parsed.result?.finalAssistantVisibleText || parsed.result?.terminalReply?.text || parsed.result?.payloads?.[0]?.text || raw
    } catch (e) {
      reply = `OpenClaw turn error: ${e instanceof Error ? e.message : String(e)}`
    }
  } else if (engine === 'claude') {
    try { reply = await askClaudeCode(message) } catch (e) { reply = `Claude Code turn error: ${e instanceof Error ? e.message : String(e)}` }
  } else if (engine === 'agy') {
    try { reply = await askAgy(message) } catch (e) { reply = `AGY turn error: ${e instanceof Error ? e.message : String(e)}` }
  } else if (engine === 'hermes') {
    try {
      const h = await askHermes(message, { oneshot: async (m) => { const raw = await out('hermes', ['chat', '-q', m, '--oneshot', '-Q'], 60000); return raw.split('\nsession_id:')[0].trim() || raw } })
      reply = h.note ? `${h.text}\n\n(${h.note})` : h.text
    } catch (e) {
      reply = `Hermes turn error: ${e instanceof Error ? e.message : String(e)}`
    }
  }

  // Persist conversation turns directly into the Card store
  try {
    const store = getPersonDataStore()
    if (store) {
      await store.addEntry(personId, { kind: 'checkin', data: { note: `[Chat with ${engine}] ${message} -> ${reply.slice(0, 100)}` } })
    }
  } catch { /* chat history best effort */ }

  // Logged on the card that asked (its own log only), else on the person's Profile Home.
  logAgentChatActivity({
    cardId: card?.cardId ?? profileHomeCardId(resolvePersonSlug(personId)),
    level: card?.level ?? 'L11',
    question: `[${engine}] ${rawMessage}`,
    answer: reply
  })

  return reply
}

/** Formats and writes the user's full Profile card brief to Hermes and OpenClaw USER.md. */
export async function syncProfileToAgents(personId = ASHUTOSH_ID): Promise<boolean> {
  const brief = await getPersonBrief(personId)
  if (!brief) return false
  const now = new Date().toISOString()
  if (state.hermesConnected && existsSync(join(home, '.hermes'))) {
    try {
      const hermesContent = `# Ashutosh - Profile & Directives\n<!-- synced-from: Cosmic Browser Profile Card | ${now} -->\n\n${brief}\n`
      await atomicWriteFile(HERMES_USER_MD, hermesContent)
    } catch { /* keep going */ }
  }
  if (state.openclawConnected && existsSync(join(home, '.openclaw', 'workspace'))) {
    try {
      const openclawContent = `# USER.md - User Model (Ashutosh)\n<!-- status: active | synced-from: Cosmic Browser Profile Card | ${now} -->\n\n${brief}\n`
      await atomicWriteFile(OPENCLAW_USER_MD, openclawContent)
    } catch { /* keep going */ }
  }
  state.lastSyncedAt = now
  return true
}

/** Returns the live bridge status, connection states, and synced categories. */
export async function getAgentBridgeStatus(personId = ASHUTOSH_ID): Promise<AgentBridgeStatus> {
  const { hermesOnline, openclawOnline } = await checkPorts()
  const mcp = await checkMcpStatus()
  const data = await getPersonDataStore()?.get(personId)
  const checkins = data?.entries.filter((e) => e.kind === 'checkin').length ?? 0
  const targets = data?.entries.filter((e) => e.kind === 'target').length ?? 0
  return {
    hermes: { online: hermesOnline, connected: state.hermesConnected, port: 9119, lastSyncedAt: state.lastSyncedAt },
    openclaw: { online: openclawOnline, connected: state.openclawConnected, port: 18789, lastSyncedAt: state.lastSyncedAt },
    syncedItems: { goal: true, stages: 5, bio: true, checkins, ways: 8 + targets },
    mcp
  }
}

/** Toggles agent connection on the bridge. When enabled, syncs immediately. */
export async function setAgentBridge(agent: 'hermes' | 'openclaw', connected: boolean, personId = ASHUTOSH_ID): Promise<AgentBridgeStatus> {
  if (agent === 'hermes') state.hermesConnected = connected
  if (agent === 'openclaw') state.openclawConnected = connected
  if (connected) await syncProfileToAgents(personId)
  return getAgentBridgeStatus(personId)
}
