import { randomUUID } from 'crypto'
import { HubStore } from '../../hubs'
import { IpcChannels } from '../../shared/ipc-contract'
import type { CompanyStore } from '../company/company-store'
import type { MonitorStore } from '../dashboard/monitor-store'
import { handleInvoke } from '../ipc/handle'
import type { ProfileStore } from '../profiles/profile-store'
import { traceHub } from '../trace'
import { fileHubPersist } from './file-persist'
import { createHubsHandlers } from './handlers'

export interface HubsIpcDeps {
  userData: string
  monitorStore: Pick<MonitorStore, 'listProjects'>
  profileStore: Pick<ProfileStore, 'get'>
  companyStore?: Pick<CompanyStore, 'listCompanies'>
}

/** Collection hubs for the screens: list, view, create, members, grants, delete, activity. */
export function registerHubsIpc(deps: HubsIpcDeps): void {
  const store = new HubStore(fileHubPersist(deps.userData), () => randomUUID())
  const h = createHubsHandlers({
    store,
    listProjects: () => deps.monitorStore.listProjects(),
    profileName: async (id) => { const p = await deps.profileStore.get(id); return p?.customName || p?.displayName || 'Unknown profile' },
    firstCompanyId: async () => (await deps.companyStore?.listCompanies())?.[0]?.id,
    trace: traceHub.buffer,
    traceRun: (options, fn) => traceHub.run(options, fn)
  })
  handleInvoke(IpcChannels.HubsList, h.list)
  handleInvoke(IpcChannels.HubsCandidates, h.candidates)
  handleInvoke(IpcChannels.HubsView, h.view)
  handleInvoke(IpcChannels.HubsCreate, h.create)
  handleInvoke(IpcChannels.HubsAddMember, h.addMember)
  handleInvoke(IpcChannels.HubsRemoveMember, h.removeMember)
  handleInvoke(IpcChannels.HubsSetGrant, h.setGrant)
  handleInvoke(IpcChannels.HubsDelete, h.delete)
  handleInvoke(IpcChannels.HubsActivity, h.activity)
}
