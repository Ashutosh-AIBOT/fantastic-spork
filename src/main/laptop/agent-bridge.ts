import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { AgentBridgeStatus } from '../../shared/laptop'
import { ASHUTOSH_ID } from '../../voidsplan'
import { getPersonBrief, getPersonDataStore } from '../people'
import { out, parsePorts } from './health'
import { atomicWriteFile } from '../storage/atomic-write'

const home = homedir()
const HERMES_USER_MD = join(home, '.hermes', 'USER.md')
const OPENCLAW_USER_MD = join(home, '.openclaw', 'workspace', 'USER.md')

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
  const data = await getPersonDataStore()?.get(personId)
  const checkins = data?.entries.filter((e) => e.kind === 'checkin').length ?? 0
  const targets = data?.entries.filter((e) => e.kind === 'target').length ?? 0
  return {
    hermes: { online: hermesOnline, connected: state.hermesConnected, port: 9119, lastSyncedAt: state.lastSyncedAt },
    openclaw: { online: openclawOnline, connected: state.openclawConnected, port: 18789, lastSyncedAt: state.lastSyncedAt },
    syncedItems: { goal: true, stages: 5, bio: true, checkins, ways: 8 + targets }
  }
}

/** Toggles agent connection on the bridge. When enabled, syncs immediately. */
export async function setAgentBridge(agent: 'hermes' | 'openclaw', connected: boolean, personId = ASHUTOSH_ID): Promise<AgentBridgeStatus> {
  if (agent === 'hermes') state.hermesConnected = connected
  if (agent === 'openclaw') state.openclawConnected = connected
  if (connected) await syncProfileToAgents(personId)
  return getAgentBridgeStatus(personId)
}
