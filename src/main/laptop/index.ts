import { IpcChannels } from '../../shared/ipc-contract'
import { handleInvoke } from '../ipc/handle'
import { detectAgents, setAgent } from './agents'
import { log } from '../logging'
import { startHealthServer } from './health-server'
import { readHealth } from './health'

export { laptopAnswer } from './answer'
export { smartCardContext, smartCardReply } from './card-chat'
export { XOMNI_MISSION } from './mission'
export { readHealth } from './health'

/**
 * The laptop side of a Smart AI card: serves its System health page, and, when the person has a Smart AI card, starts Hermes and Paperclip if they are not running
 * (once, a few seconds after the app starts; each with its one fixed command).
 */
export function startLaptop(hasSmartCard: () => Promise<boolean>): void {
  startHealthServer()
  handleInvoke(IpcChannels.LaptopStatus, async () => { try { const [health, agents] = await Promise.all([readHealth(), detectAgents()]); return { ok: true as const, value: { health, agents } } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  setTimeout(() => {
    void hasSmartCard().then(async (yes) => {
      if (!yes) return
      for (const a of await detectAgents()) if (a.installed && !a.running && a.startable) { log.info('starting an agent for the Smart AI card', { agent: a.id }); await setAgent(a.id, true) }
    }).catch((e) => log.warn('could not start the agents of the Smart AI card', { error: String(e) }))
  }, 8000)
}
