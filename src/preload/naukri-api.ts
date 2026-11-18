import { ipcRenderer } from 'electron'
import { IpcChannels, type NaukriApi } from '../shared/ipc-contract'

/** window.api.naukri bridge: thin wrappers, all validation happens in main. */
export const naukriApi: NaukriApi = {
  state: () => ipcRenderer.invoke(IpcChannels.NaukriState),
  run: () => ipcRenderer.invoke(IpcChannels.NaukriRun),
  saveSettings: (patch) => ipcRenderer.invoke(IpcChannels.NaukriSaveSettings, patch),
  applyOpen: (key) => ipcRenderer.invoke(IpcChannels.NaukriApplyOpen, key),
  applyPress: (key) => ipcRenderer.invoke(IpcChannels.NaukriApplyPress, key),
  applyDraft: (key) => ipcRenderer.invoke(IpcChannels.NaukriApplyDraft, key),
  applyFill: (key, drafts) => ipcRenderer.invoke(IpcChannels.NaukriApplyFill, { key, drafts }),
  autoStatus: () => ipcRenderer.invoke(IpcChannels.NaukriAutoStatus),
  autoReset: () => ipcRenderer.invoke(IpcChannels.NaukriAutoReset),
  applyClose: () => ipcRenderer.invoke(IpcChannels.NaukriApplyClose),
  person: () => ipcRenderer.invoke(IpcChannels.NaukriPerson),
  refreshPerson: () => ipcRenderer.invoke(IpcChannels.NaukriRefreshPerson),
  setAnswer: (label, value) => ipcRenderer.invoke(IpcChannels.NaukriSetAnswer, { label, value }),
  markApplied: (key, applied) => ipcRenderer.invoke(IpcChannels.NaukriMarkApplied, { key, applied }),
  agent: (message, history) => ipcRenderer.invoke(IpcChannels.NaukriAgent, { message, history }),
  onChanged: (cb) => {
    const h = (): void => cb()
    ipcRenderer.on(IpcChannels.NaukriChanged, h)
    return () => { ipcRenderer.removeListener(IpcChannels.NaukriChanged, h) }
  }
}
