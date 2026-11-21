import { ipcRenderer } from 'electron'
import { IpcChannels, type WebsiteScrapersApi } from '../shared/ipc-contract'

/** window.api.websiteScrapers bridge: thin wrappers, all validation happens in main. */
export const websiteScrapersApi: WebsiteScrapersApi = {
  list: () => ipcRenderer.invoke(IpcChannels.WebsiteScrapersList),
  run: (siteId) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersRun, siteId),
  runs: (siteId) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersRuns, siteId),
  items: (siteId) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersItems, siteId),
  scopeView: () => ipcRenderer.invoke(IpcChannels.WebsiteScrapersScopeView),
  scopeSites: (domain) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersScopeSites, domain),
  setRule: (key, rule) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersRule, { key, rule }),
  upcoming: (limit) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersUpcoming, limit),
  toggleMany: (ids, on) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersToggleMany, { ids, on }),
  scopeStatus: (ids) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersScopeStatus, ids),
  pauseAll: (paused) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersPause, paused),
  scopeToggle: (key, on) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersScopeToggle, { key, on }),
  candidates: () => ipcRenderer.invoke(IpcChannels.WebsiteScrapersCandidates),
  setEnabled: (siteId, enabled) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersSetEnabled, { siteId, enabled }),
  site: (siteId) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersSite, siteId),
  cardStats: (ids) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersCardStats, ids),
  ask: (siteId, message) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersAsk, { siteId, message }),
  probe: (siteId) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersProbe, siteId),
  readNow: (siteIds) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersReadNow, siteIds),
  page: (req) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersPage, req),
  day: (siteIds, day) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersDay, { siteIds, day }),
  days: (siteIds) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersDays, siteIds),
  cardSchedule: (siteIds) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersCardSchedule, siteIds),
  setCardSchedule: (siteIds, times) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersSetCardSchedule, { siteIds, times }),
  contact: () => ipcRenderer.invoke(IpcChannels.WebsiteScrapersContact),
  setContact: (url) => ipcRenderer.invoke(IpcChannels.WebsiteScrapersSetContact, url)
}
