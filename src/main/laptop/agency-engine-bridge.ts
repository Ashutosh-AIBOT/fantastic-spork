import { spawn } from 'node:child_process'
import { existsSync, promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWriteFile } from '../storage/atomic-write'
import { out } from './health'
import { ensureCosmicHermesProfile } from './hermes-profile'
import { AGENCY_ENGINE_SERVER_KEY, agencyEngineMcpPath, agencyEngineServerPath } from './agency-engine-connect'
import { upsertHermesMcpConfig, upsertJsonMcpServer, upsertOpencodeMcpConfig } from './mcp-config-register'

const home = homedir()
const AGENCY_PORT = 47400
let serverEnsured = false

/**
 * Starts agency-engine-core's HTTP server in the background the first time anything needs it, so Xomni's
 * native `agency_*` tools (`tools/agency-engine.ts`) have "by default" access with no manual setup — the
 * same store Hermes/OpenClaw/Claude Code reach through their own `agency-engine-mcp`, and its Kanban board.
 */
export async function ensureAgencyEngineServer(): Promise<void> {
  if (serverEnsured) return
  try {
    const res = await fetch(`http://127.0.0.1:${AGENCY_PORT}/api/health`, { signal: AbortSignal.timeout(800) })
    if (res.ok) { serverEnsured = true; return }
  } catch { /* nothing listening yet — start it below */ }
  const script = agencyEngineServerPath()
  if (!existsSync(script)) return
  try {
    spawn('node', [script], { detached: true, stdio: 'ignore', env: process.env }).unref()
    serverEnsured = true
  } catch { /* best-effort: the tools will just report "not reachable" until it's started by hand */ }
}

/** Registers agency-engine into one agent's own config — same upsert helpers as `registerAgentMcp` (cosmic-card), but global: one tracker for every project, no personId/cardId. */
export async function registerAgencyEngineMcp(agent: 'openclaw' | 'hermes' | 'opencode' | 'agy' | 'claude', h = home): Promise<void> {
  const script = agencyEngineMcpPath()
  if (!existsSync(script)) return
  const args = [script]
  try {
    if (agent === 'openclaw') {
      await out('openclaw', ['mcp', 'set', AGENCY_ENGINE_SERVER_KEY, JSON.stringify({ command: 'node', args })], 15000)
    } else if (agent === 'hermes') {
      const key = AGENCY_ENGINE_SERVER_KEY.replace(/-/g, '_')
      const baseCfg = join(h, '.hermes', 'config.yaml')
      if (existsSync(baseCfg)) await atomicWriteFile(baseCfg, upsertHermesMcpConfig(await fs.readFile(baseCfg, 'utf8'), key, args), { mode: 0o600 })
      const profileCfg = join(ensureCosmicHermesProfile(h), 'config.yaml')
      const curProfile = existsSync(profileCfg) ? await fs.readFile(profileCfg, 'utf8') : ''
      await atomicWriteFile(profileCfg, upsertHermesMcpConfig(curProfile, key, args), { mode: 0o600 })
    } else if (agent === 'opencode') {
      const ocDir = join(h, '.config', 'opencode')
      const ocCfg = join(ocDir, 'opencode.jsonc')
      const cur = existsSync(ocCfg) ? await fs.readFile(ocCfg, 'utf8') : ''
      await fs.mkdir(ocDir, { recursive: true })
      await atomicWriteFile(ocCfg, upsertOpencodeMcpConfig(cur, args, AGENCY_ENGINE_SERVER_KEY))
    } else if (agent === 'agy') {
      const agyDir = join(h, '.gemini', 'antigravity')
      const agyCfg = join(agyDir, 'mcp_config.json')
      const cur = existsSync(agyCfg) ? await fs.readFile(agyCfg, 'utf8') : ''
      await fs.mkdir(agyDir, { recursive: true })
      await atomicWriteFile(agyCfg, upsertJsonMcpServer(cur, AGENCY_ENGINE_SERVER_KEY, 'node', args))
    } else if (agent === 'claude') {
      const claudeCfg = join(h, '.claude.json')
      const cur = existsSync(claudeCfg) ? await fs.readFile(claudeCfg, 'utf8') : ''
      await atomicWriteFile(claudeCfg, upsertJsonMcpServer(cur, AGENCY_ENGINE_SERVER_KEY, 'node', args), { mode: 0o600 })
    }
  } catch { /* best-effort, same as cosmic-card's registration */ }
}

/** Registers agency-engine into Hermes, OpenClaw and Claude Code once — idempotent upserts, safe on every boot. */
export async function registerAgencyEngineEverywhere(h = home): Promise<void> {
  for (const agent of ['hermes', 'openclaw', 'claude'] as const) await registerAgencyEngineMcp(agent, h)
}
