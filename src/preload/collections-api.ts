import { ipcRenderer } from 'electron'
import { IpcChannels, type CollectionsApi } from '../shared/ipc-contract'

/** window.api.collections bridge: thin wrappers, all validation happens in main. */
export const collectionsApi: CollectionsApi = {
  powersList: (projectId) => ipcRenderer.invoke(IpcChannels.CollectionsPowersList, projectId),
  powersSet: (req) => ipcRenderer.invoke(IpcChannels.CollectionsPowersSet, req),
  scrapingView: (projectId) => ipcRenderer.invoke(IpcChannels.CollectionsScrapingView, projectId),
  scrapingSites: (req) => ipcRenderer.invoke(IpcChannels.CollectionsScrapingSites, req),
  scrapingToggle: (req) => ipcRenderer.invoke(IpcChannels.CollectionsScrapingToggle, req),
  systemTree: () => ipcRenderer.invoke(IpcChannels.CollectionsSystemTree),
  onEmbedSnapshot: (callback) => { const l = (_e: Electron.IpcRendererEvent, s: Parameters<typeof callback>[0]): void => callback(s); ipcRenderer.on(IpcChannels.EmbedSnapshot, l); return () => ipcRenderer.removeListener(IpcChannels.EmbedSnapshot, l) },
  countryGet: (code) => ipcRenderer.invoke(IpcChannels.CollectionsCountryGet, code),
  countryRefresh: () => ipcRenderer.invoke(IpcChannels.CollectionsCountryRefresh),
  systemActive: (on) => ipcRenderer.invoke(IpcChannels.CollectionsSystemActive, on),
  setWorld: (world, space, user) => ipcRenderer.invoke(IpcChannels.CollectionsWorld, { world, space, user }),
  scrapingLinks: (siteId) => ipcRenderer.invoke(IpcChannels.CollectionsScrapingLinks, siteId),
  scrapingFeed: (req) => ipcRenderer.invoke(IpcChannels.CollectionsScrapingFeed, req),
  scrapingAsk: (req) => ipcRenderer.invoke(IpcChannels.CollectionsScrapingAsk, req),
  agentAsk: (req) => ipcRenderer.invoke(IpcChannels.CollectionsAgentAsk, req),
  agentInfo: (req) => ipcRenderer.invoke(IpcChannels.CollectionsAgentInfo, req),
  agentTraces: (req) => ipcRenderer.invoke(IpcChannels.CollectionsAgentTraces, req),
  agentTrace: (n) => ipcRenderer.invoke(IpcChannels.CollectionsAgentTrace, n),
  laptopStatus: () => ipcRenderer.invoke(IpcChannels.LaptopStatus),
  laptopStorage: (force) => ipcRenderer.invoke(IpcChannels.LaptopStorage, force),
  laptopSecurity: () => ipcRenderer.invoke(IpcChannels.LaptopSecurity),
  laptopCleanCache: (targetIds) => ipcRenderer.invoke(IpcChannels.LaptopCleanCache, targetIds),
  laptopAnalyze: (kind) => ipcRenderer.invoke(IpcChannels.LaptopAnalyze, kind),
  agentBridgeStatus: (personId) => ipcRenderer.invoke(IpcChannels.AgentBridgeStatus, personId),
  agentBridgeSet: (agent, connected, personId) => ipcRenderer.invoke(IpcChannels.AgentBridgeSet, { agent, connected, personId }),
  agentBridgeSync: (personId) => ipcRenderer.invoke(IpcChannels.AgentBridgeSync, personId),
  agentBridgeMcpRegister: (agent, personId) => ipcRenderer.invoke(IpcChannels.AgentBridgeMcpRegister, { agent, personId }),
  agentBridgeAskEngine: (req) => ipcRenderer.invoke(IpcChannels.AgentBridgeAskEngine, req),
  traceRead: (req) => ipcRenderer.invoke(IpcChannels.CollectionsTraceRead, req),
  tabKeysList: (projectId) => ipcRenderer.invoke(IpcChannels.CollectionsTabKeysList, projectId),
  tabKeySet: (req) => ipcRenderer.invoke(IpcChannels.CollectionsTabKeySet, req),
  auditSessions: () => ipcRenderer.invoke(IpcChannels.CollectionsSessionsAudit)
}
