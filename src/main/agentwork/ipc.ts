import { IpcChannels } from '../../shared/ipc-contract'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { createAgentWorkHandlers } from './handlers'
import { fetchForCard, openSignInWindow } from './session'

export function registerAgentWorkIpc(): void {
  const h = createAgentWorkHandlers({
    fetchFor: fetchForCard,
    openSignIn: openSignInWindow,
    log: { info: (m, meta) => log.info(m, meta), warn: (m, meta) => log.warn(m, meta) }
  })
  handleInvoke(IpcChannels.AgentWorkHealth, h.health)
  handleInvoke(IpcChannels.AgentWorkListAgents, h.listAgents)
  handleInvoke(IpcChannels.AgentWorkDispatch, h.dispatch)
  handleInvoke(IpcChannels.AgentWorkSessionEvents, h.sessionEvents)
  handleInvoke(IpcChannels.AgentWorkCreateAgent, h.createAgent)
  handleInvoke(IpcChannels.AgentWorkSessionStatus, h.sessionStatus)
  handleInvoke(IpcChannels.AgentWorkSignIn, h.signIn)
}
