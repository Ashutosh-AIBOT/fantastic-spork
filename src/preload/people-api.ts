import { ipcRenderer } from 'electron'
import { IpcChannels, type PeopleApi } from '../shared/ipc-contract'

/** window.api.people bridge: thin wrappers, all validation happens in main. */
export const peopleApi: PeopleApi = {
  list: () => ipcRenderer.invoke(IpcChannels.PeopleList),
  create: (name, planetId, country) => ipcRenderer.invoke(IpcChannels.PeopleCreate, { name, planetId, country }),
  setActive: (id) => ipcRenderer.invoke(IpcChannels.PeopleSetActive, id)
}
