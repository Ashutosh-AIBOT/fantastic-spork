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
import { retrieveCardXomniRag } from '../research'
import { buildLayers, contextPreamble, writeLayerFiles } from './context-layers'
import { readFreelancerGoals } from '../card-control'
import { cosmicHermesHome, ensureCosmicHermesProfile, hermesEnv, probeHermesHealth } from './hermes-profile'
import { extractHermesCosmicMcpEntries, upsertHermesMcpConfig, upsertJsonMcpServer, upsertOpencodeMcpConfig } from './mcp-config-register'

const home = homedir()
const localDate = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const OPENCLAW_USER_MD = join(home, '.openclaw', 'workspace', 'USER.md')
const OPENCLAW_CONFIG = join(home, '.openclaw', 'openclaw.json')
const MCP_SCRIPT = mcpScriptPath()

/** The cosmic-card tools AGY and Claude Code may call in headless mode: read tools plus safe card-scoped self-improvement / MCP-suggestion tools (shell, delete, and key-use stay refused). */
export const AGY_READ_TOOLS = [
  'get_card', 'get_project_card', 'get_summary', 'get_card_chat_history', 'list_card_activity', 'list_card_entries', 'list_card_schedules', 'list_cards_in_scope', 'list_profile_projects', 'get_profile_project', 'list_card_types', 'ask_card_agent', 'read_card_activity', 'read_card_logs', 'read_activity_combined', 'read_logs', 'search_knowledge', 'knowledge_query', 'get_laptop_health', 'get_laptop_storage', 'get_laptop_security', 'get_morning_report', 'get_agent_bridge_status', 'list_answer_modes', 'get_host_info',
  'card_guardrails_read', 'card_guardrails_improve', 'memory_recall', 'memory_remember', 'desk_list', 'desk_today', 'desk_add', 'browser_use_task', 'computer_use_vscode_task', 'hierarchy_overview', 'hierarchy_run_all_schedules',
  'skill_evaluate_bar', 'skill_propose_to_parent', 'skill_parent_review_distribute', 'skill_vault_list', 'skill_retire_inherited',
  'xomni_files_list', 'xomni_file_read', 'xomni_suggest_rule'
] as const
const CODING_TOOLS = [
  ...AGY_READ_TOOLS, 'create_profile_project', 'assign_card_task_to_agent', 'run_card_agent_task', 'card_agent_report_to_xomni',
  'trash_profile_project', 'restore_profile_project', 'list_trashed_projects', 'add_card_check', 'send_card_chat',
  'add_card_entry', 'update_card_entry', 'freelancer_set_goals', 'freelancer_get_goals',
  'freelancer_handover_controller', 'freelancer_step_execute', 'freelancer_step_report', 'freelancer_coding_harness',
  'computer_use_status', 'computer_use_toggle', 'computer_use_action', 'computer_use_a2a_request'
] as const

export function askClaudeCode(message: string, run: typeof execFile = execFile, opts?: { cwd?: string; coding?: boolean }): Promise<string> {
  const tools = (opts?.coding ? CODING_TOOLS : AGY_READ_TOOLS).map((t) => `mcp__cosmic-card__${t}`).join(',')
  return new Promise((resolve, reject) => {
    run('claude', ['-p', '--output-format', 'json', '--max-turns', opts?.coding ? '16' : '8', '--allowedTools', tools, '--', message], { cwd: opts?.cwd || home, timeout: 180_000, maxBuffer: 8_000_000, env: { ...process.env, CLAUDE_CODE_ENTRYPOINT: 'cosmic-xomni' } }, (err, stdout) => {
      const text = String(stdout ?? '')
      try {
        const j = JSON.parse(text) as { result?: string; is_error?: boolean; subtype?: string }
        if (j.result?.trim()) return resolve(j.result.trim())
        return reject(new Error(j.subtype ? `Claude Code stopped (${j.subtype})` : 'Claude Code gave no answer'))
      } catch { return err ? reject(err) : resolve(text.trim() || 'Claude Code gave no answer') }
    })
  })
}

const agySettings = (coding = false): string => JSON.stringify({
  permissions: {
    allow: (coding ? CODING_TOOLS : AGY_READ_TOOLS).map((t) => `mcp(cosmic-card/${t})`),
  },
})

export function askAgy(message: string, run: typeof execFile = execFile, opts?: { cwd?: string; coding?: boolean }): Promise<string> {
  return new Promise((resolve, reject) => {
    run('agy', ['--output-format', 'json', `--settings=${agySettings(opts?.coding)}`, ...(opts?.coding ? ['--mode=auto', '--dangerously-skip-permissions'] : []), `--print=${message}`], { cwd: opts?.cwd || home, timeout: 180_000, maxBuffer: 8_000_000 }, (err, stdout) => {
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

/** Check which agent ports / gateway / ACP are online. */
async function checkPorts(h = home): Promise<{ hermesOnline: boolean; openclawOnline: boolean }> {
  let ports = new Set<number>()
  try {
    const ss = await out('ss', ['-ltnpH'], 3000)
    ports = new Set(parsePorts(ss).map((p) => p.port))
  } catch { /* ignore */ }
  const hermesProbe = await probeHermesHealth(ports, { home: h }).catch(() => ({ online: ports.has(9119) }))
  return { hermesOnline: hermesProbe.online, openclawOnline: ports.has(18789) }
}

/** Check if MCP server is registered in OpenClaw, Hermes and OpenCode configs. */
async function checkMcpStatus(h = home): Promise<{ openclawRegistered: boolean; hermesRegistered: boolean; opencodeRegistered: boolean; scriptPath: string }> {
  let openclawRegistered = false
  let hermesRegistered = false
  let opencodeRegistered = false
  const openclawCfg = h === home ? OPENCLAW_CONFIG : join(h, '.openclaw', 'openclaw.json')
  const hermesProfileCfg = join(cosmicHermesHome(h), 'config.yaml')
  const hermesBaseCfg = join(h, '.hermes', 'config.yaml')
  const opencodeCfg = join(h, '.config', 'opencode', 'opencode.jsonc')
  try {
    if (existsSync(openclawCfg)) openclawRegistered = (await fs.readFile(openclawCfg, 'utf8')).includes('cosmic-card')
  } catch { /* ignore */ }
  try {
    const cfgPath = existsSync(hermesProfileCfg) ? hermesProfileCfg : hermesBaseCfg
    if (existsSync(cfgPath)) hermesRegistered = extractHermesCosmicMcpEntries(await fs.readFile(cfgPath, 'utf8')).length > 0
  } catch { /* ignore */ }
  try {
    if (existsSync(opencodeCfg)) opencodeRegistered = (await fs.readFile(opencodeCfg, 'utf8')).includes('cosmic-card')
  } catch { /* ignore */ }
  return { openclawRegistered, hermesRegistered, opencodeRegistered, scriptPath: MCP_SCRIPT }
}

/** Register Cosmic Card MCP server into OpenClaw, Hermes (isolated cosmic profile + base config) or OpenCode for a specific person/card. */
export async function registerAgentMcp(
  agent: 'openclaw' | 'hermes' | 'opencode' | 'agy' | 'claude',
  personId = ASHUTOSH_ID,
  cardId?: string,
  opts?: { home?: string; scriptPath?: string }
): Promise<AgentBridgeStatus> {
  const h = opts?.home ?? home
  const script = opts?.scriptPath ?? MCP_SCRIPT
  const args = [script, personId, '--agent', agent, ...(cardId ? ['--card', cardId] : [])]
  const serverKey = cardId ? `cosmic-card-${cardId.replace(/[^a-z0-9_-]/gi, '_').slice(0, 32)}` : 'cosmic-card'
  if (agent === 'openclaw') {
    try {
      await out('openclaw', ['mcp', 'set', serverKey, JSON.stringify({ command: 'node', args })], 15000)
    } catch { /* fallback */ }
  } else if (agent === 'hermes') {
    try {
      const key = serverKey.replace(/-/g, '_')
      const baseCfg = join(h, '.hermes', 'config.yaml')
      if (existsSync(baseCfg)) {
        const curBase = await fs.readFile(baseCfg, 'utf8')
        await atomicWriteFile(baseCfg, upsertHermesMcpConfig(curBase, key, args), { mode: 0o600 })
      }
      const profileDir = ensureCosmicHermesProfile(h)
      const profileCfg = join(profileDir, 'config.yaml')
      const curProfile = existsSync(profileCfg) ? await fs.readFile(profileCfg, 'utf8') : ''
      await atomicWriteFile(profileCfg, upsertHermesMcpConfig(curProfile, key, args), { mode: 0o600 })
    } catch { /* ignore */ }
  } else if (agent === 'opencode') {
    try {
      const ocDir = join(h, '.config', 'opencode')
      const ocCfg = join(ocDir, 'opencode.jsonc')
      const cur = existsSync(ocCfg) ? await fs.readFile(ocCfg, 'utf8') : ''
      await fs.mkdir(ocDir, { recursive: true })
      await atomicWriteFile(ocCfg, upsertOpencodeMcpConfig(cur, args, 'cosmic-card'))
    } catch { /* ignore */ }
  } else if (agent === 'agy') {
    try {
      const agyDir = join(h, '.gemini', 'antigravity')
      const agyCfg = join(agyDir, 'mcp_config.json')
      const cur = existsSync(agyCfg) ? await fs.readFile(agyCfg, 'utf8') : ''
      await fs.mkdir(agyDir, { recursive: true })
      await atomicWriteFile(agyCfg, upsertJsonMcpServer(cur, serverKey, 'node', args))
    } catch { /* ignore */ }
  } else if (agent === 'claude') {
    try {
      const claudeCfg = join(h, '.claude.json')
      const cur = existsSync(claudeCfg) ? await fs.readFile(claudeCfg, 'utf8') : ''
      await atomicWriteFile(claudeCfg, upsertJsonMcpServer(cur, serverKey, 'node', args), { mode: 0o600 })
    } catch { /* ignore */ }
  }
  return getAgentBridgeStatus(personId, h)
}

/** Query OpenClaw or Hermes directly from Xomni and store conversation in the Card. */
export interface EngineCardScope { cardId: string; level: CardLevelId | 'app'; label: string; cardType?: string; workspacePath?: string }

/** The scope line every OpenClaw/Hermes turn starts with (P14): which card is asking, and that only its own subtree counts. */
export const scopedEngineMessage = (message: string, card?: EngineCardScope): string =>
  card ? `[Cosmic card "${card.label}" (${card.level}, id ${card.cardId}). Answer only about this card and the cards inside it; use the cosmic-card MCP tools for its data.]\n${message}` : message

export async function askAgentEngine(engine: 'openclaw' | 'hermes' | 'claude' | 'agy', rawMessage: string, personId = ASHUTOSH_ID, card?: EngineCardScope, history?: string): Promise<string> {
  // The agent sees the answer style, the context layers and the chat so far; the log keeps only the question itself.
  const isCoding = card?.level === 'L12' && ['freelance', 'freelancer', 'coding_project'].includes(String(card.cardType ?? '').toLowerCase())
  const workspacePath = card?.workspacePath || (isCoding && card?.cardId ? readFreelancerGoals(card.cardId)?.workspacePath : undefined)
  const cardRag = card?.cardId ? retrieveCardXomniRag(card.cardId, rawMessage, { maxChars: 1600 }).snippet : ''
  const deskText = [deskLayer(personId, rawMessage), cardRag ? `Card Xomni RAG:\n${cardRag}` : ''].filter(Boolean).join('\n\n')
  const layers = buildLayers({ brief: await getPersonBrief(personId).catch(() => ''), date: localDate(), desk: deskText })
  try { writeLayerFiles(layers) } catch { /* the files are a convenience for agents that read files */ }
  const preamble = contextPreamble(layers, undefined, { coding: true, workspacePath })
  const message = `${preamble}\n\n${scopedEngineMessage(history ? `${history.slice(0, 9000)}\n\nNew question: ${rawMessage}` : rawMessage, card)}`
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
    try { reply = await askClaudeCode(message, execFile, { cwd: isCoding ? workspacePath : undefined, coding: true }) } catch (e) { reply = `Claude Code turn error: ${e instanceof Error ? e.message : String(e)}` }
  } else if (engine === 'agy') {
    try { reply = await askAgy(message, execFile, { cwd: isCoding ? workspacePath : undefined, coding: true }) } catch (e) { reply = `AGY turn error: ${e instanceof Error ? e.message : String(e)}` }
  } else if (engine === 'hermes') {
    try {
      ensureCosmicHermesProfile()
      const cardEnv = hermesEnv(process.env, home)
      const h = await askHermes(message, {
        acpOptions: { cwd: workspacePath, workspacePath, codingSession: true, env: cardEnv },
        oneshot: async (m) => { const raw = await out('hermes', ['chat', '-q', m, '--oneshot', '-Q'], 60000, cardEnv); return raw.split('\nsession_id:')[0].trim() || raw }
      })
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

/** Formats and writes the user's full Profile card brief to Hermes (cosmic profile + base) and OpenClaw USER.md. */
export async function syncProfileToAgents(personId = ASHUTOSH_ID): Promise<boolean> {
  const brief = await getPersonBrief(personId)
  if (!brief) return false
  const now = new Date().toISOString()
  if (state.hermesConnected) {
    try {
      const profileDir = ensureCosmicHermesProfile()
      const hermesContent = `# Ashutosh - Profile & Directives\n<!-- synced-from: Cosmic Browser Profile Card | ${now} -->\n\n${brief}\n`
      await atomicWriteFile(join(profileDir, 'USER.md'), hermesContent)
      if (existsSync(join(home, '.hermes'))) await atomicWriteFile(join(home, '.hermes', 'USER.md'), hermesContent)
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
export async function getAgentBridgeStatus(personId = ASHUTOSH_ID, h = home): Promise<AgentBridgeStatus> {
  const { hermesOnline, openclawOnline } = await checkPorts(h)
  const mcp = await checkMcpStatus(h)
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
