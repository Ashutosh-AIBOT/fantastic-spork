import { IpcChannels } from '../../shared/ipc-contract'
import { ChildAgents } from '../../xomni'
import { slack } from '../../suites-collection'
import { syncCardAgents } from '../dashboard/card-agents'
import type { DashboardChatService } from '../dashboard/chat-service'
import type { MonitorStore } from '../dashboard/monitor-store'
import { TabKeyStore } from '../dashboard/tab-key-store'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { traceHub } from '../trace'
import { registerHubsIpc } from '../hubs/ipc'
import { registerNaukriIpc } from '../naukri'
import { registerWebsiteScrapersIpc } from '../website-scrapers'
import { registerPeopleIpc } from '../people'
import { createCollectionsHandlers } from './handlers'
import { electronVault } from './vault'

const tabKeyStores = new Map<string, TabKeyStore>()

/** The one tab-key store for a folder, shared by the settings service and the IPC handlers. */
export function tabKeyStoreFor(rootDir: string): TabKeyStore {
  let store = tabKeyStores.get(rootDir)
  if (!store) { store = new TabKeyStore(rootDir, electronVault()); tabKeyStores.set(rootDir, store) }
  return store
}

export interface CollectionsIpcDeps {
  monitorStore: Pick<MonitorStore, 'listProjects' | 'upsertProject'>
  chatService: Pick<DashboardChatService, 'sendMessage' | 'loadMessages'>
  dashboardRoot: string
  /** With userData, enables the collection hubs. */
  profileStore?: Parameters<typeof registerHubsIpc>[0]['profileStore']
  userData?: string
  companyStore?: Parameters<typeof registerHubsIpc>[0]['companyStore']
}

/** Powers, the 15-minute trace and tab keys for the screens; also keeps each card's child agents in step with its powers. */
export function registerCollectionsIpc(deps: CollectionsIpcDeps): { agents: ChildAgents } {
  const agents = new ChildAgents()
  const slackPort: slack.SlackPort = slack.createSlackPort({ monitorStore: deps.monitorStore, chatService: deps.chatService })
  const sync = (project: Parameters<typeof syncCardAgents>[0]): void => {
    try { syncCardAgents(project, { agents, slackPort }) } catch (err) { log.warn('could not update card agents', { error: String(err) }) }
  }
  void deps.monitorStore.listProjects().then((projects) => projects.forEach(sync)).catch((err) => log.warn('could not start card agents', { error: String(err) }))
  const h = createCollectionsHandlers({ monitorStore: deps.monitorStore, tabKeys: tabKeyStoreFor(deps.dashboardRoot), trace: traceHub.buffer, onPowersChanged: sync })
  handleInvoke(IpcChannels.CollectionsPowersList, h.powersList)
  handleInvoke(IpcChannels.CollectionsPowersSet, h.powersSet)
  handleInvoke(IpcChannels.CollectionsTraceRead, h.traceRead)
  handleInvoke(IpcChannels.CollectionsTabKeysList, h.tabKeysList)
  handleInvoke(IpcChannels.CollectionsTabKeySet, h.tabKeySet)
  if (deps.userData && deps.profileStore) registerHubsIpc({ userData: deps.userData, monitorStore: deps.monitorStore, profileStore: deps.profileStore, companyStore: deps.companyStore })
  if (deps.userData) { registerWebsiteScrapersIpc(deps.userData); registerNaukriIpc(deps.userData); registerPeopleIpc(deps.userData) }
  return { agents }
}
