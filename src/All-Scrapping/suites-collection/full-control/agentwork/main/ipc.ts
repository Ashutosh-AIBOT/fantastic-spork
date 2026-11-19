import { IpcChannels } from '../../../../../shared/ipc-contract'
import { handleInvoke } from '../../../../../main/ipc/handle'
import { log } from '../../../../../main/logging'
import { createAgentWorkHandlers } from './handlers'
import { fetchForCard, openSignInWindow } from './session'

export function registerAgentWorkIpc(deps: { monitorStore: { listProjects: () => Promise<Array<{ id: string; profileId?: string }>> } }): void {
  const h = createAgentWorkHandlers({
    fetchFor: fetchForCard,
    openSignIn: openSignInWindow,
    profileIdFor: async (projectId) => (await deps.monitorStore.listProjects()).find((p) => p.id === projectId)?.profileId || undefined,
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
