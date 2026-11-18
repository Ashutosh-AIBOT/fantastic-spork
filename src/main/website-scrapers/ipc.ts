import { mkdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { IpcChannels, type ScraperResult } from '../../shared/ipc-contract'
import {
  RateLimiter, adaptSite, createFetcher, createLatestStore, createRawFetcher, createRobots, createScraperService, registry,
  type ScraperService, type SiteSummaryRecord
} from '../../suites-collection/website-scrapers/shared-website-scraper'
import { CUSTOM_SITES as jobSites } from '../../suites-collection/jobportals-scrapper/job-engine'
import { CUSTOM_SITES as sourceSites } from '../../suites-collection/domains-scrapper/domain-engine'
import { createBrowserHttp, partitionForTab, routeHttp } from './browser-http'
import { runNaukriSearch } from './job-run'
import { probePageFromEnv } from './page-probe'
import { atomicWriteFile } from '../storage/atomic-write'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { traceHub } from '../trace'

const loaders: Record<string, () => Promise<unknown>> = { ...sourceSites, ...jobSites }
const FEEDS = new Set(['weworkremotely', 'arxiv-org', 'himalayas'])
/** How a site is read: a feed, a public API, or its server-rendered listing page. */
const RUNG = (id: string): 'api' | 'feed' | 'listing' | 'browser' => (FEEDS.has(id) ? 'feed' : id === 'naukri' ? 'browser' : id === 'internshala' ? 'listing' : 'api')

const reply = async <T>(fn: () => Promise<T>): Promise<ScraperResult<T>> => {
  try { return { ok: true, value: await fn() } } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) } }
}

/** One service for the app, built on first use so a missing contact URL only affects the scraper page. */
export function registerWebsiteScrapersIpc(userData: string): () => void {
  const root = join(userData, 'website-scrapers')
  const file = (key: string): string => join(root, key)
  const io = {
    read: async (k: string): Promise<string | null> => { try { return await readFile(file(k), 'utf8') } catch { return null } },
    write: async (k: string, t: string): Promise<void> => { await mkdir(dirname(file(k)), { recursive: true }); await atomicWriteFile(file(k), t) }
  }
  void probePageFromEnv(userData)
  if (process.env.COSMIC_JOB_RUN === 'naukri') void runNaukriSearch(userData).catch((e) => log.warn('job-run failed', { error: String(e) }))
  const sites = registry.sites.filter((s) => s.status === 'custom' && loaders[s.id]) as SiteSummaryRecord[]
  let service: ScraperService | null = null
  let timer: ReturnType<typeof setInterval> | null = null
  const get = (): ScraperService => {
    if (service) return service
    const limiter = new RateLimiter(2000, 4)
    const robots = createRobots(createRawFetcher({ limiter }))
    service = createScraperService({
      http: routeHttp(createFetcher({ limiter, robots }), createBrowserHttp(() => partitionForTab(userData, 'naukri', 'persist:scraper-naukri')), ['naukri.com']), store: createLatestStore(io), sink: traceHub.sink, suiteId: 'job-scrapers', sites,
      load: async (id) => adaptSite(id, await loaders[id]!(), RUNG(id)),
      settings: { read: () => io.read('settings.json'), write: (t) => io.write('settings.json', t) }
    })
    timer = setInterval(() => { void service?.tick().catch((e) => log.warn('scraper tick failed', { error: String(e) })) }, 60_000)
    return service
  }
  handleInvoke(IpcChannels.WebsiteScrapersList, () => reply(() => get().list()))
  handleInvoke(IpcChannels.WebsiteScrapersRun, (id: string) => reply(() => get().runNow(String(id))))
  handleInvoke(IpcChannels.WebsiteScrapersRuns, (id: string) => reply(() => get().runs(String(id))))
  handleInvoke(IpcChannels.WebsiteScrapersItems, (id: string) => reply(() => get().items(String(id))))
  handleInvoke(IpcChannels.WebsiteScrapersSetEnabled, (p: { siteId: string; enabled: boolean }) => reply(async () => { await get().setEnabled(String(p?.siteId), p?.enabled === true); return null }))
  return () => { if (timer) clearInterval(timer); service?.stop() }
}
