import { ipcRenderer } from 'electron'
import { IpcChannels } from '../shared/ipc-contract'
import type { HubsApi } from '../shared/contracts/hubs'

/** window.api.hubs bridge: thin wrappers, all validation happens in main. */
export const hubsApi: HubsApi = {
  list: (companyId) => ipcRenderer.invoke(IpcChannels.HubsList, companyId),
  candidates: (companyId, hubId) => ipcRenderer.invoke(IpcChannels.HubsCandidates, { companyId, hubId }),
  view: (hubId) => ipcRenderer.invoke(IpcChannels.HubsView, hubId),
  create: (req) => ipcRenderer.invoke(IpcChannels.HubsCreate, req),
  addMember: (req) => ipcRenderer.invoke(IpcChannels.HubsAddMember, req),
  removeMember: (req) => ipcRenderer.invoke(IpcChannels.HubsRemoveMember, req),
  setGrant: (req) => ipcRenderer.invoke(IpcChannels.HubsSetGrant, req),
  delete: (hubId) => ipcRenderer.invoke(IpcChannels.HubsDelete, hubId),
  activity: (hubId) => ipcRenderer.invoke(IpcChannels.HubsActivity, hubId)
}
