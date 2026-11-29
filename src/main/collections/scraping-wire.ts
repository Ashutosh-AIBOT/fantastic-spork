import { IpcChannels } from '../../shared/ipc-contract'
import { handleInvoke } from '../ipc/handle'
import type { MonitorStore } from '../dashboard/monitor-store'
import { registerWebsiteScrapersIpc } from '../website-scrapers'
import { useScraperScope } from '../scraper-control'
import { createFollowing, followedByAny } from './following'
import type { SystemCards } from '../system'
import type { createScrapingHandlers } from './scraping-handlers'
import type { SiteChat } from '../website-scrapers'

/** Starts the website scrapers (read first what cards follow) and answers a card's feed and questions about it. Returns the stop function. */
export function wireScraping(userData: string, store: Pick<MonitorStore, 'listProjects'>, sc: ReturnType<typeof createScrapingHandlers>, system?: SystemCards, chat?: SiteChat): { stop: () => void; ask: ReturnType<typeof createFollowing>['ask'] } {
  const scrapers = registerWebsiteScrapersIpc(userData, { followed: async () => followedByAny(await store.listProjects()), chat })
  const f = createFollowing({ store, service: scrapers.service, scopeOn: scrapers.scopeOn, toggle: (projectId, key, on) => sc.toggle({ projectId, key, on }), system, chat })
  useScraperScope({ isOn: scrapers.scopeOn(), toggleMany: scrapers.toggleMany })
  handleInvoke(IpcChannels.CollectionsScrapingFeed, f.feed)
  handleInvoke(IpcChannels.CollectionsScrapingAsk, f.ask)
  return { stop: scrapers.stop, ask: f.ask }
}
