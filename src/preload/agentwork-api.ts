import { ipcRenderer } from 'electron'
import { IpcChannels, type AgentWorkApi } from '../shared/ipc-contract'

/** window.api.agentwork bridge: thin wrappers, all validation and isolation happen in main. */
export const agentworkApi: AgentWorkApi = {
  health: (target) => ipcRenderer.invoke(IpcChannels.AgentWorkHealth, target),
  listAgents: (target) => ipcRenderer.invoke(IpcChannels.AgentWorkListAgents, target),
  dispatch: (req) => ipcRenderer.invoke(IpcChannels.AgentWorkDispatch, req),
  sessionEvents: (req) => ipcRenderer.invoke(IpcChannels.AgentWorkSessionEvents, req),
  createAgent: (req) => ipcRenderer.invoke(IpcChannels.AgentWorkCreateAgent, req),
  sessionStatus: (target) => ipcRenderer.invoke(IpcChannels.AgentWorkSessionStatus, target),
  signIn: (target) => ipcRenderer.invoke(IpcChannels.AgentWorkSignIn, target)
}
