import { IpcChannels } from '../../shared/ipc-contract'
import { handleInvoke } from '../ipc/handle'
import { detectAgents, setAgent } from './agents'
import { log } from '../logging'
import { startHealthServer } from './health-server'
import { readHealth } from './health'
import { cleanSafeCaches, readStorageAnalysis } from './storage'
import { readSecurityReport } from './security'
import { analyzeLaptopWithNim } from './ai-analyze'
import { getAgentBridgeStatus, setAgentBridge, syncProfileToAgents, registerAgentMcp, askAgentEngine } from './agent-bridge'

export { laptopAnswer } from './answer'
export { smartCardContext, smartCardReply } from './card-chat'
export { XOMNI_MISSION } from './mission'
export { readHealth } from './health'
export { getAgentBridgeStatus, setAgentBridge, syncProfileToAgents, registerAgentMcp, askAgentEngine } from './agent-bridge'

/**
 * The laptop side of a Smart AI card: serves its System health page and A2A Agent Bridge, and, when the person has a Smart AI card, starts Hermes and Paperclip if they are not running
 * (once, a few seconds after the app starts; each with its one fixed command).
 */
export function startLaptop(hasSmartCard: () => Promise<boolean>): void {
  startHealthServer()
  handleInvoke(IpcChannels.LaptopStatus, async () => { try { const [health, agents] = await Promise.all([readHealth(), detectAgents()]); return { ok: true as const, value: { health, agents } } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopStorage, async (force?: boolean) => { try { return { ok: true as const, value: await readStorageAnalysis(Boolean(force)) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopSecurity, async () => { try { return { ok: true as const, value: await readSecurityReport() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopCleanCache, async (targetIds?: string[]) => { try { return { ok: true as const, value: await cleanSafeCaches(targetIds) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopAnalyze, async (kind: 'storage' | 'security') => { try { const data = kind === 'storage' ? await readStorageAnalysis() : await readSecurityReport(); return { ok: true as const, value: await analyzeLaptopWithNim(kind, data) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.AgentBridgeStatus, async (personId?: string) => { try { return { ok: true as const, value: await getAgentBridgeStatus(personId) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.AgentBridgeSet, async (p: { agent: 'hermes' | 'openclaw'; connected: boolean; personId?: string }) => { try { return { ok: true as const, value: await setAgentBridge(p.agent, p.connected, p.personId) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.AgentBridgeSync, async (personId?: string) => { try { await syncProfileToAgents(personId); return { ok: true as const, value: await getAgentBridgeStatus(personId) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.AgentBridgeMcpRegister, async (payload: { agent: 'openclaw' | 'hermes'; personId?: string } | 'openclaw' | 'hermes') => {
    const agent = typeof payload === 'string' ? payload : payload.agent
    const personId = typeof payload === 'string' ? undefined : payload.personId
    try { return { ok: true as const, value: await registerAgentMcp(agent, personId) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } }
  })
  handleInvoke(IpcChannels.AgentBridgeAskEngine, async (p: { engine: 'openclaw' | 'hermes'; message: string; personId?: string }) => { try { return { ok: true as const, value: await askAgentEngine(p.engine, p.message, p.personId) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  setTimeout(() => {
    void hasSmartCard().then(async (yes) => {
      if (!yes) return
      void syncProfileToAgents().catch(() => undefined) // auto-sync initial profile context to connected agents
      for (const a of await detectAgents()) if (a.installed && !a.running && a.startable) { log.info('starting an agent for the Smart AI card', { agent: a.id }); await setAgent(a.id, true) }
    }).catch((e) => log.warn('could not start the agents of the Smart AI card', { error: String(e) }))
  }, 8000)
}
