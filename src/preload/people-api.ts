import { ipcRenderer } from 'electron'
import { IpcChannels, type PeopleApi } from '../shared/ipc-contract'

/** window.api.people bridge: thin wrappers, all validation happens in main. */
export const peopleApi: PeopleApi = {
  list: () => ipcRenderer.invoke(IpcChannels.PeopleList),
  create: (name, planetId, country) => ipcRenderer.invoke(IpcChannels.PeopleCreate, { name, planetId, country }),
  setActive: (id) => ipcRenderer.invoke(IpcChannels.PeopleSetActive, id),
  data: (personId) => ipcRenderer.invoke(IpcChannels.PeopleData, personId),
  setValue: (personId, key, value) => ipcRenderer.invoke(IpcChannels.PeopleSetValue, { personId, key, value }),
  addEntry: (personId, entry) => ipcRenderer.invoke(IpcChannels.PeopleAddEntry, { personId, entry }),
  updateEntry: (personId, entryId, patch) => ipcRenderer.invoke(IpcChannels.PeopleUpdateEntry, { personId, entryId, patch }),
  removeEntry: (personId, entryId) => ipcRenderer.invoke(IpcChannels.PeopleRemoveEntry, { personId, entryId }),
  context: (personId) => ipcRenderer.invoke(IpcChannels.PeopleContext, personId),
  getMyGoals: (personId) => ipcRenderer.invoke(IpcChannels.PeopleMyGoalsGet, personId),
  saveMyGoalsPlan: (personId, plan, changeNote) => ipcRenderer.invoke(IpcChannels.PeopleMyGoalsSavePlan, { personId, plan, changeNote }),
  logMyGoalsResult: (personId, date, patch) => ipcRenderer.invoke(IpcChannels.PeopleMyGoalsLogResult, { personId, date, patch }),
  getSystemMode: (personId) => ipcRenderer.invoke(IpcChannels.SystemModeGet, personId),
  runSystemDeltaNow: (personId) => ipcRenderer.invoke(IpcChannels.SystemModeRunDelta, personId),
  runSystemQueueNow: (personId) => ipcRenderer.invoke(IpcChannels.SystemModeRunQueue, personId),
  toggleSystemTask: (personId, taskId, enabled) => ipcRenderer.invoke(IpcChannels.SystemModeToggleTask, { personId, taskId, enabled })
}
