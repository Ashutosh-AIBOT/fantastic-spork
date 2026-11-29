import { scopeOfCard } from '../scraper-control'
import { createScrapingHandlers } from './scraping-handlers'
import { logSessionAudit, runSessionAudit } from '../profiles/card-session-audit'
import { startCardSessionSync } from '../profiles/card-web-sync'
import { IpcChannels } from '../../shared/ipc-contract'
import { ChildAgents } from '../../xomni'
import { slack } from '../../All-Scrapping/suites-collection'
import { syncCardAgents } from '../dashboard/card-agents'
import type { DashboardChatService } from '../dashboard/chat-service'
import type { MonitorStore } from '../dashboard/monitor-store'
import { TabKeyStore } from '../dashboard/tab-key-store'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { traceHub } from '../trace'
import { registerHubsIpc } from '../hubs/ipc'
import { registerNaukriIpc } from '../naukri'
import { wireCountries } from '../countries'
import { CardTypeSqliteStore } from '../storage/card-type-sqlite-store'
import { DomainSqliteStore } from '../storage/domain-sqlite-store'
import { CosmosSqliteStore } from '../storage/cosmos-sqlite-store'
import { join } from 'node:path'
import { createSystem, wireSystem } from '../system'
import { wireScraping } from './scraping-wire'
import { wireAgents } from './agent-wire'
import { registerPeopleIpc } from '../people'
import { createCollectionsHandlers } from './handlers'
import { electronVault } from './vault'
import { startLaptop } from '../laptop'
import { registerCardActivity } from '../card-activity'
import { registerSchedules } from '../schedules'
import { registerKeys } from '../keys'
import { createAppCardControl, handleCardControlHttp, resolveAppCard, type CardControl } from '../card-control'
import { initAppVaultService, registerVaultIpc } from '../data-vault'
import type { McpRoute } from '../laptop'

const tabKeyStores = new Map<string, TabKeyStore>()

/** The one tab-key store for a folder, shared by the settings service and the IPC handlers. */
export function tabKeyStoreFor(rootDir: string): TabKeyStore {
  let store = tabKeyStores.get(rootDir)
  if (!store) { store = new TabKeyStore(rootDir, electronVault()); tabKeyStores.set(rootDir, store) }
  return store
}

export interface CollectionsIpcDeps {
  monitorStore: Pick<MonitorStore, 'listProjects' | 'upsertProject'> & Partial<Pick<MonitorStore, 'deleteProject'>>
  /** Tells the windows the project cards changed (after an agent changed one through card control). */
  broadcastSnapshot?: () => Promise<void>
  chatService: Pick<DashboardChatService, 'sendMessage' | 'loadMessages'>
  dashboardRoot: string
  /** With userData, enables the collection hubs. */
  profileStore?: Parameters<typeof registerHubsIpc>[0]['profileStore']
  userData?: string
  /** The person's AI (their own key), for agents that answer with it. */
  /** The names of profiles and workspaces, for the agents that speak for them. */
  agentNames?: { profiles: () => Promise<Array<{ id: string; displayName: string }>>; workspaces: () => Promise<Array<{ id: string; name: string }>> }
  /** Which key an agent of this card uses (its own, the global one, or none). */
  aiKeyLevel?: (projectId: string) => Promise<'tab' | 'card' | 'global' | 'none'>
  aiProvider?: (projectId?: string) => Promise<{ chat: (messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, opts?: { maxTokens?: number; temperature?: number }) => Promise<{ content: string }> } | null>
  companyStore?: Parameters<typeof registerHubsIpc>[0]['companyStore']
}

/** Card control over the dashboard's project cards; every change is broadcast so open windows update live. */
function cardControlFor(deps: CollectionsIpcDeps): { control: CardControl; mcpRoute: McpRoute } {
  const changed = (): void => { void deps.broadcastSnapshot?.().catch((err) => log.warn('could not broadcast project change', { error: String(err) })) }
  const control = createAppCardControl({
    list: () => deps.monitorStore.listProjects(),
    upsert: async (project) => { const saved = await deps.monitorStore.upsertProject({ project }); changed(); return saved },
    remove: async (projectId) => {
      if (!deps.monitorStore.deleteProject) throw new Error('Deleting project cards is not available here.')
      await deps.monitorStore.deleteProject(projectId); changed()
    }
  })
  return { control, mcpRoute: (req, res, path, personId) => handleCardControlHttp(control, req, res, path, personId, resolveAppCard) }
}

/** Powers, the 15-minute trace and tab keys for the screens; also keeps each card's child agents in step with its powers. */
export function registerCollectionsIpc(deps: CollectionsIpcDeps): { agents: ChildAgents } {
  const agents = new ChildAgents()
  const slackPort: slack.SlackPort = slack.createSlackPort({ monitorStore: deps.monitorStore, chatService: deps.chatService })
  const sync = (project: Parameters<typeof syncCardAgents>[0]): void => {
    try { syncCardAgents(project, { agents, slackPort }) } catch (err) { log.warn('could not update card agents', { error: String(err) }) }
  }
  const cards = (): Promise<Array<{ id: string; profileId?: string }>> => deps.monitorStore.listProjects().then((ps) => ps.filter((p) => !p.system).map((p) => ({ id: p.id, profileId: p.profileId })))
  startCardSessionSync(cards)
  // The copy engine tests itself at every start; with COSMIC_SESSION_AUDIT=1 every card and every open tab is checked too, 25 s after start.
  void logSessionAudit().catch(() => undefined)
  if (process.env.COSMIC_SESSION_AUDIT === '1') setTimeout(() => { void cards().then((cs) => logSessionAudit(cs)).catch(() => undefined) }, 25_000)
  void deps.monitorStore.listProjects().then((projects) => projects.forEach(sync)).catch((err) => log.warn('could not start card agents', { error: String(err) }))
  const h = createCollectionsHandlers({ monitorStore: deps.monitorStore, tabKeys: tabKeyStoreFor(deps.dashboardRoot), trace: traceHub.buffer, onPowersChanged: sync })
  handleInvoke(IpcChannels.CollectionsPowersList, h.powersList)
  handleInvoke(IpcChannels.CollectionsPowersSet, h.powersSet)
  const system = deps.userData ? createSystem(deps.userData) : undefined
  const sc = createScrapingHandlers(deps.monitorStore, sync, system?.cards)
  wireSystem(system, deps)
  if (deps.userData) {
    wireCountries(deps.userData)
    const dbPath = join(deps.userData, 'dashboard', 'cosmic-cards.db')
    new CardTypeSqliteStore(dbPath)
    new DomainSqliteStore(dbPath)
    new CosmosSqliteStore(dbPath)
    initAppVaultService({
      vaultDir: join(deps.userData, 'data-vault'),
      userDataDir: deps.userData,
      osVault: electronVault(),
      exportAppLogs: () => log.export().content
    })
    registerVaultIpc()
  }
  handleInvoke(IpcChannels.CollectionsScrapingView, sc.view)
  handleInvoke(IpcChannels.CollectionsScrapingSites, sc.sites)
  handleInvoke(IpcChannels.CollectionsScrapingToggle, sc.toggle)
  handleInvoke(IpcChannels.CollectionsScrapingLinks, sc.links)
  startLaptop(async () => (await deps.monitorStore.listProjects()).some((p) => p.cardType === 'smart_ai'), cardControlFor(deps))
  handleInvoke(IpcChannels.CollectionsTraceRead, h.traceRead)
  handleInvoke(IpcChannels.CollectionsTabKeysList, h.tabKeysList)
  handleInvoke(IpcChannels.CollectionsTabKeySet, h.tabKeySet)
  handleInvoke(IpcChannels.CollectionsSessionsAudit, async () => { try { return { ok: true as const, value: await runSessionAudit(await cards()) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  if (deps.userData && deps.profileStore) registerHubsIpc({ userData: deps.userData, monitorStore: deps.monitorStore, profileStore: deps.profileStore, companyStore: deps.companyStore })
  if (deps.userData) { const siteChat = deps.aiProvider ? async (m: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, projectId?: string) => { const p = await deps.aiProvider!(projectId); return p ? (await p.chat(m, { maxTokens: 500, temperature: 0.2 })).content : null } : undefined; const scraping = wireScraping(deps.userData, deps.monitorStore, sc, system?.cards, siteChat); wireAgents(deps, scraping.ask, siteChat, { sites: (id) => (system?.cards.has(id) ? system.cards.siteIds(id).length : 0), websites: (id) => (system?.cards.has(id) ? system.cards.siteIds(id) : scopeOfCard(id)) }); registerNaukriIpc(deps.userData, deps.aiProvider ? { chat: async (m) => { const p = await deps.aiProvider!(); return p ? (await p.chat(m, { maxTokens: 700, temperature: 0.3 })).content : null } } : undefined); registerPeopleIpc(deps.userData); registerCardActivity(deps.userData); registerSchedules(deps.userData); void registerKeys(deps.userData).catch((e) => log.warn('keys could not start', { error: String(e) })) }
  return { agents }
}
