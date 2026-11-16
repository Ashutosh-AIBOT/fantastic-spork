import { ipcRenderer } from 'electron'
import { IpcChannels, type NetworkApi } from '../shared/ipc-contract'

/** window.api.network bridge (moved unchanged from preload/index.ts). */
export const networkApi: NetworkApi = {
  getRequests: (partitionKey, filter) =>
    ipcRenderer.invoke(IpcChannels.NetworkGetRequests, { partitionKey, filter }),
  getTokens: (partitionKey) =>
    ipcRenderer.invoke(IpcChannels.NetworkGetTokens, { partitionKey }),
  clear: (partitionKey) =>
    ipcRenderer.invoke(IpcChannels.NetworkClear, { partitionKey }),
  onOpenDrawer: (callback) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      payload: { partitionKey: string; tab: 'apis' | 'logs' | 'auth' }
    ) => callback(payload)
    ipcRenderer.on('open-live-api-drawer', listener)
    return () => ipcRenderer.removeListener('open-live-api-drawer', listener)
  },
  getCookies: (partitionKey) =>
    ipcRenderer.invoke(IpcChannels.NetworkGetCookies, { partitionKey }),
  executeRequest: (partitionKey, request) =>
    ipcRenderer.invoke(IpcChannels.NetworkExecuteRequest, { partitionKey, request })
}
