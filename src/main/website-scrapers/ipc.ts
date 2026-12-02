import { noteScrapeRun } from '../report-centre'
import { cardActivity, logTrigger } from '../card-activity'
import { createKnowledge, normalizeTimelineItem, type InRun, type Knowledge } from '../knowledge'
import type { GoalScrapeSpec } from '../card-runtime/goal-subscriptions'
import { IpcChannels, type ScraperResult, type ScraperSiteDetail } from '../../shared/ipc-contract'
import {
  PARALLEL_SITES, RateLimiter, adaptSite, loadSources, createGenericScraper, createFetcher, createHealthLog, createLatestStore, createRawFetcher, createRobots, createHistoryStore, createScraperService, createStateStore, createStatsStore, hintOf, registry,
  type PoliteHttp, type Rung, type ScraperService, type SiteSummaryRecord
} from '../../All-Scrapping/tester-website-scrapers/shared-website-scraper'
import { CUSTOM_SITES as jobSites } from '../../All-Scrapping/jobs-scrapper/job-engine'
import { CUSTOM_SITES as sourceSites } from '../../All-Scrapping/domains-scrapper/domain-engine'
import { rowMetaOf, scopeIndex, siteFacts } from '../collections/scraping-handlers'
import { askSite, type SiteChat } from './ask'
import { createContact } from './contact'
import { createGlobalScope, type GlobalScope } from './scope'
import { createBrowserHttp, partitionForTab, routeHttp } from './browser-http'
import { probePageFromEnv } from './page-probe'
import { leaderLoader } from '../../All-Scrapping/shared-leader-readers'
import { jobLoader } from '../../All-Scrapping/jobs-scrapper/shared-job-readers'
import { leadLoader } from '../../All-Scrapping/leads-scrapper/shared-lead-readers'
import { boardLoader } from '../../All-Scrapping/shared-board-readers'
import { openKvAt } from '../storage/sqlite-kv'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { traceHub } from '../trace'

const loaders: Record<string, () => Promise<unknown>> = { ...sourceSites, ...jobSites }
/** The reader of a website: its own module, or (the researched cards of a World Leaders person) one made from its id. */
const loaderOf = (id: string): (() => Promise<unknown>) | undefined => loaders[id] ?? leaderLoader(id) ?? jobLoader(id) ?? leadLoader(id) ?? boardLoader(id)
const FEEDS = new Set(['weworkremotely', 'arxiv-org', 'himalayas'])
/** How a site is read: a feed, a public API, or its server-rendered listing page. */
const RUNG = (id: string): 'api' | 'feed' | 'listing' | 'browser' => (FEEDS.has(id) ? 'feed' : id === 'naukri' ? 'browser' : id === 'internshala' ? 'listing' : 'api')

/** The addresses of a website in the sources (the generic reader reads from all of them). */
const siteLinks = (id: string, rowOn?: (rowId: string) => boolean): string[] => { try { const all = loadSources(id); const mine = rowOn ? all.filter((r) => rowOn(r.id)) : all; return (mine.length ? mine : all).map((s) => s.url) } catch { return [] } }

/** A website tab of a card can be a row of the sources (a channel, a section of a site): it is read as the website it belongs to. */
const siteOf = (id: string): string => (registry.sites.some((s) => s.id === id) ? id : rowMetaOf(id)?.host ?? id)

const reply = async <T>(fn: () => Promise<T>): Promise<ScraperResult<T>> => {
  try { return { ok: true, value: await fn() } } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) } }
}

/** The scrapers' store, with each run record also given to the knowledge store. */
const withRunCopy = <T extends { addRun(site: string, run: InRun): Promise<void> }>(st: T, k: Knowledge): T => ({ ...st, addRun: async (site: string, run: InRun) => { await st.addRun(site, run); k.onRun(site, run); noteScrapeRun(run) } }) as T

export interface WebsiteScrapersHandle {
  stop: () => void
  service: () => ScraperService | null
  scopeOn: () => (siteId: string) => boolean
  toggleMany: (ids: string[], on: boolean) => Promise<void>
  registerGoalJob: (spec: GoalScrapeSpec) => void
  goalJobs: () => GoalScrapeSpec[]
}

let active: WebsiteScrapersHandle | null = null
export const websiteScrapers = (): WebsiteScrapersHandle | null => active

/** One service for the app, built on first use so a missing contact URL only affects the scraper page. */
export function registerWebsiteScrapersIpc(userData: string, opts: { followed?: () => Promise<ReadonlySet<string>>; /** The person's AI (their own key), for the agent of each website. */ chat?: SiteChat } = {}): WebsiteScrapersHandle {
  // The scraper's documents (items, history, runs, stats, state, the owner's switches) live in one SQLite file; the old folder of ~50,000 files is moved into it once, at the first start.
  const opened = openKvAt(userData, 'website-scrapers').then((r) => { if (r.moved > 0) log.info('website scraper files moved into the database', { files: r.moved }); return r.kv })
  const io = {
    read: async (k: string): Promise<string | null> => (await opened).read(k),
    write: async (k: string, t: string): Promise<void> => (await opened).write(k, t),
    list: async (prefix: string): Promise<string[]> => (await opened).list(prefix),
    remove: async (k: string): Promise<void> => (await opened).remove(k)
  }
  void probePageFromEnv(userData)
  const contact = createContact(io)
  const states = createStateStore(io); const stats = createStatsStore(io); const rawHistory = createHistoryStore(io); const healthLog = createHealthLog(io)
  // Plan v4 dual-write: every read and run also goes to the knowledge store (history kept beyond 120 days, gates, stories); the scrapers never wait for it.
  const knowledge = createKnowledge(userData)
  const history: typeof rawHistory = { ...rawHistory, add: async (site, items) => { await rawHistory.add(site, items); knowledge.onRead(site, items.map((item) => normalizeTimelineItem({ ...item, siteId: item.siteId || site }))) } }
  setTimeout(() => { void knowledge.importFrom(io).then((r) => { if (r.items) log.info('knowledge store: imported the scrapers history', r) }).catch((e) => log.warn('knowledge import failed', { error: String(e) })) }, 60_000).unref?.()
  // The job portals run on their own; every website of the domains (also the ones with a reader of their own) runs only while it is switched on.
  const sites = registry.sites.filter((s) => s.status === 'custom' && s.kind === 'job' && loaders[s.id]) as SiteSummaryRecord[]
  const pool = registry.sites.filter((s) => s.kind === 'source' && s.domain !== null && s.domain >= 0 && s.status !== 'blocked' && s.status !== 'tool') as SiteSummaryRecord[]
  const idle = registry.sites.filter((s) => s.kind === 'source' && (s.status === 'blocked' || s.status === 'tool')) as SiteSummaryRecord[]
  /** The schedule in force: the owner's rule; else a rate worth more than the adaptive one (a hint, like an hourly feed); else the default, which adapts. */
  const ruleFor = (id: string): { rule: { timesPerDay: number; windowStartHour: number; windowEndHour: number }; from: 'default' | 'group' | 'domain' | 'site' } => { const r = scope?.ruleOf(id) ?? { rule: { timesPerDay: 3, windowStartHour: 6, windowEndHour: 22 }, from: 'default' as const }; const h = hintOf(id)?.schedule; return r.from === 'default' && h ? { rule: h, from: 'default' } : r }
  let scope: GlobalScope | null = null
  let service: ScraperService | null = null
  let timer: ReturnType<typeof setInterval> | null = null
  const get = (): ScraperService => {
    if (service) return service
    // The fetcher is built at the first request, so the pages (numbers, logs, schedule, agent) work before a contact address is set; only reading a website needs it.
    let fetcher: PoliteHttp | null = null
    const lazyHttp: PoliteHttp = { get: (url, o) => { if (!fetcher) { const limiter = new RateLimiter(2000, PARALLEL_SITES); const mine = contact.value() || undefined; const robots = createRobots(createRawFetcher({ limiter, contact: mine })); fetcher = routeHttp(createFetcher({ limiter, robots, contact: mine }), createBrowserHttp(() => partitionForTab(userData, 'naukri', 'persist:scraper-naukri')), ['naukri.com']) } return fetcher.get(url, o) } }
    service = createScraperService({
      http: lazyHttp, store: withRunCopy(createLatestStore(io), knowledge), sink: traceHub.sink, suiteId: 'job-scrapers', sites, pool, idle, scopeOn: (id) => scope?.on(id) ?? false, inDomain: (id, d) => scopeIndex().domainsOfSite?.get(id)?.includes(d) ?? false, followed: opts.followed, scheduleOf: (id) => ruleFor(id).rule, state: states, stats, history, healthLog, latestOf: (id) => hintOf(id)?.latestN, adaptive: (id) => ruleFor(id).from === 'default' && !hintOf(id)?.schedule,
      load: async (id) => { const loader = loaderOf(id); if (!loader) return createGenericScraper(registry.sites.find((s) => s.id === id)!, siteLinks(id, (r) => scope?.rowOn(r) ?? false), states.memory(id), hintOf(id)); const mod = await loader(); return adaptSite(id, mod, (mod as { RUNG?: Rung }).RUNG ?? RUNG(id)) },
      settings: { read: () => io.read('settings.json'), write: (t) => io.write('settings.json', t) },
      perMinute: 30,
      hostCap: {},
      hostOf: (id) => { const u = registry.sites.find((s) => s.id === id)?.url; try { return u ? new URL(u).hostname : id } catch { return id } }
    })
    // Once a day (and at start): delete the stored items of websites that are off for everyone and followed by nobody.
    const prune = async (): Promise<void> => { if (!scope) return; void history.prune(Date.now(), pool.map((p) => p.id)).catch(() => undefined); const mine = (await opts.followed?.()) ?? new Set<string>(); const n = await service?.prune(new Set(pool.filter((p) => !scope?.chosen(p.id) && !mine.has(p.id)).map((p) => p.id))); if (n) log.info('removed stored items of websites that are off', { sites: n }) }
    setTimeout(() => void prune().catch(() => undefined), 120_000); setInterval(() => void prune().catch(() => undefined), 86_400_000).unref?.()
    timer = setInterval(() => { void service?.tick().catch((e) => log.warn('scraper tick failed', { error: String(e) })) }, 60_000)
    return service
  }
  // The scope is read at start; with websites switched on the scheduler runs without anyone opening the page.
  const childGoalJobs = new Map<string, GoalScrapeSpec>()
  const loadGoalJobs = io.read('goal-jobs.json').then((raw) => {
    if (!raw) return
    const parsed = JSON.parse(raw) as GoalScrapeSpec[]
    if (Array.isArray(parsed)) for (const spec of parsed) if (spec?.id && !childGoalJobs.has(spec.id)) childGoalJobs.set(spec.id, spec)
  }).catch(() => undefined)
  const ready = Promise.all([createGlobalScope(io), contact.load(), loadGoalJobs]).then(([s]) => { scope = s; if (s.anyOn()) { try { get() } catch (e) { log.warn('website scrapers wait for a contact address', { error: e instanceof Error ? e.message : String(e) }) } } return s })
  /** One website's control data (its row, numbers, what was learned, the schedule in force), or null when there is no such website. */
  const siteDetail = async (id: string): Promise<ScraperSiteDetail | null> => {
    await ready; const d = await get().detail(id); if (!d) return null
    const { row, stats, learned, adaptive } = d; const rule = ruleFor(id)
    return { id: row.id, name: row.name, host: row.host, url: row.url, domain: row.domain, on: row.enabled, running: row.running, health: row.health, lastRun: row.lastRun, nextRunAt: row.nextRunAt, itemCount: row.itemCount, stats, adaptive, status: row.status, note: hintOf(id)?.note, reason: hintOf(id)?.reason,
      learned: { feedUrl: learned.recipe?.feedUrl, noFeed: learned.recipe?.noFeed, rung: learned.recipe?.rung, times: learned.times, restUntil: learned.restUntil, lastNewAt: learned.lastNewAt }, rule: { ...(adaptive && learned.times ? { ...rule.rule, timesPerDay: learned.times } : rule.rule), from: rule.from } }
  }
  handleInvoke(IpcChannels.WebsiteScrapersSite, (id: string) => reply(() => siteDetail(siteOf(String(id)))))
  handleInvoke(IpcChannels.WebsiteScrapersAsk, (p: { siteId: string; message: string }) => reply(async () => {
    const id = siteOf(String(p?.siteId)); const detail = await siteDetail(id); if (!detail) throw new Error('This website is not in the list.')
    const svc = get()
    return askSite({ message: String(p?.message ?? ''), detail, items: await svc.items(id), runs: await svc.runs(id), chat: opts.chat,
      act: { runNow: async () => { svc.refresh([id]) }, setOn: async (on) => { await scope?.toggle(`s:${id}`, on); get() }, setTimes: async (n) => { await scope?.setRule(`s:${id}`, { timesPerDay: n, windowStartHour: 6, windowEndHour: 22 }) } } })
  }))
  handleInvoke(IpcChannels.WebsiteScrapersProbe, (id: string) => reply(async () => { await ready; const sid = siteOf(String(id)); const why = hintOf(sid)?.reason; if (why) return { rung: 'none', health: 'blocked', reason: why, count: 0, titles: [] }; return get().probe(sid) }))
  handleInvoke(IpcChannels.WebsiteScrapersReadNow, (ids: string[]) => reply(async () => { await ready; logTrigger({ name: 'scraper-read-now', detail: `${Array.isArray(ids) ? ids.length : 0} sites` }, cardActivity()); return get().refresh([...new Set((Array.isArray(ids) ? ids : []).filter((i) => typeof i === 'string').slice(0, 500).map(siteOf))].filter((i) => !hintOf(i)?.reason)) }))
  const hostsOf = (ids: unknown): string[] => [...new Set((Array.isArray(ids) ? ids : []).filter((i): i is string => typeof i === 'string').slice(0, 2000).map(siteOf))]
  handleInvoke(IpcChannels.WebsiteScrapersPage, (p: { siteIds: string[]; day?: string; q?: string; tag?: string; page?: number; pageSize?: number }) => reply(async () => { await ready; if (p?.day !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(p.day))) throw new Error('That is not a day.'); return get().page({ sites: hostsOf(p?.siteIds), day: p?.day, q: typeof p?.q === 'string' ? p.q.slice(0, 100) : undefined, tag: typeof p?.tag === 'string' ? p.tag : undefined, page: Number(p?.page) || 1, pageSize: Number(p?.pageSize) || 25 }) }))
  handleInvoke(IpcChannels.WebsiteScrapersDay, (p: { siteIds: string[]; day: string }) => reply(async () => { await ready; if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p?.day))) throw new Error('That is not a day.'); return get().day(hostsOf(p?.siteIds), p.day) }))
  handleInvoke(IpcChannels.WebsiteScrapersDays, (ids: string[]) => reply(async () => { await ready; return get().days(hostsOf(ids)) }))
  const scheduleOf = async (ids: string[]) => { const hosts = hostsOf(ids).filter((h) => !hintOf(h)?.reason); const s = scope!.schedule(hosts); const next = (await get().upcoming(500)).filter((u) => hosts.includes(u.id)).map((u) => u.at); return { ...s, nextAt: s.on > 0 && next.length ? Math.min(...next) : null } }
  handleInvoke(IpcChannels.WebsiteScrapersCardSchedule, (ids: string[]) => reply(async () => { await ready; return scheduleOf(ids) }))
  handleInvoke(IpcChannels.WebsiteScrapersSetCardSchedule, (p: { siteIds: string[]; times: 0 | 1 | 2 | 3 | 'auto' }) => reply(async () => {
    await ready; const hosts = hostsOf(p?.siteIds).filter((h) => !hintOf(h)?.reason); const t = p?.times
    if (t !== 0 && t !== 1 && t !== 2 && t !== 3 && t !== 'auto') throw new Error('That is not a schedule.')
    await scope!.apply(hosts, t !== 0, t === 'auto' || t === 0 ? null : { timesPerDay: t, windowStartHour: 6, windowEndHour: 22 }); get(); return scheduleOf(p.siteIds)
  }))
  handleInvoke(IpcChannels.WebsiteScrapersCardStats, (ids: string[]) => reply(async () => { await ready; const asked = Array.isArray(ids) ? ids.filter((i) => typeof i === 'string').slice(0, 2000) : []
    const byId = await get().stats([...new Set(asked.map(siteOf))]); return Object.fromEntries(asked.filter((i) => byId[siteOf(i)]).map((i) => [i, byId[siteOf(i)]])) // keyed by what was asked (a row of a card shows its website's numbers)
  }))
  handleInvoke(IpcChannels.WebsiteScrapersContact, () => reply(async () => { await ready; return contact.status() }))
  handleInvoke(IpcChannels.WebsiteScrapersSetContact, (url: string) => reply(async () => {
    await ready; const st = await contact.set(url)
    if (timer) clearInterval(timer); service?.stop(); service = null // the next read builds the fetcher again with the new address
    if (st.ok && scope?.anyOn()) get()
    return st
  }))
  handleInvoke(IpcChannels.WebsiteScrapersScopeView, () => reply(async () => (await ready).view()))
  handleInvoke(IpcChannels.WebsiteScrapersScopeSites, (domain: number) => reply(async () => {
    await ready
    return (await get().listDomain(Number(domain))).map((r) => ({ id: r.id, name: r.name, host: r.host, status: r.status, on: r.enabled, ...siteFacts(r.id), rule: scope ? { ...scope.ruleOf(r.id).rule, from: scope.ruleOf(r.id).from } : undefined,
      run: { at: r.lastRun?.at ?? null, outcome: r.lastRun?.outcome ?? null, items: r.itemCount, health: r.health.health, reason: r.health.reason ?? r.lastRun?.reason, nextRunAt: r.nextRunAt, running: r.running } }))
  }))
  handleInvoke(IpcChannels.WebsiteScrapersRule, (p: { key: string; rule: { timesPerDay: number; windowStartHour: number; windowEndHour: number } | null }) => reply(async () => (await ready).setRule(p?.key, p?.rule ?? null)))
  handleInvoke(IpcChannels.WebsiteScrapersUpcoming, (limit?: number) => reply(async () => { await ready; return get().upcoming(Number(limit) || 20) }))
  handleInvoke(IpcChannels.WebsiteScrapersToggleMany, (p: { ids: string[]; on: boolean }) => reply(async () => { const v = await (await ready).toggleMany(p?.ids, p?.on); get(); return v }))
  handleInvoke(IpcChannels.WebsiteScrapersScopeStatus, (ids: string[]) => reply(async () => (await ready).status(Array.isArray(ids) ? ids.filter((i) => typeof i === 'string') : [])))
  handleInvoke(IpcChannels.WebsiteScrapersPause, (paused: boolean) => reply(async () => (await ready).pause(paused)))
  handleInvoke(IpcChannels.WebsiteScrapersScopeToggle, (p: { key: string; on: boolean }) => reply(async () => { const v = await (await ready).toggle(p?.key, p?.on); get(); return v }))
  handleInvoke(IpcChannels.WebsiteScrapersCandidates, () => reply(async () => { await ready; return get().candidates() }))
  handleInvoke(IpcChannels.WebsiteScrapersList, () => reply(() => get().list()))
  handleInvoke(IpcChannels.WebsiteScrapersRun, (id: string) => reply(() => { logTrigger({ name: 'scraper-run', detail: String(id).slice(0, 80) }, cardActivity()); return get().runNow(siteOf(String(id))) }))
  handleInvoke(IpcChannels.WebsiteScrapersRuns, (id: string) => reply(() => get().runs(siteOf(String(id)))))
  handleInvoke(IpcChannels.WebsiteScrapersItems, (id: string) => reply(() => get().items(siteOf(String(id)))))
  handleInvoke(IpcChannels.WebsiteScrapersSetEnabled, (p: { siteId: string; enabled: boolean }) => reply(async () => { await get().setEnabled(String(p?.siteId), p?.enabled === true); return null }))
  /** What the Scraper Controller may do with the global scope: ask whether a site is on, and switch many on or off in one save (keys are `s:<id>`). */
  const toggleMany = async (ids: string[], on: boolean): Promise<void> => { await (await ready).toggleMany(ids, on); if (on) get() }
  const registerGoalJob = (spec: GoalScrapeSpec): void => {
    childGoalJobs.set(spec.id, spec)
    void loadGoalJobs.then(() => io.write('goal-jobs.json', JSON.stringify([...childGoalJobs.values()]))).catch(() => undefined)
  }
  const goalJobs = (): GoalScrapeSpec[] => [...childGoalJobs.values()]
  active = { stop: () => { if (timer) clearInterval(timer); service?.stop(); active = null }, service: () => service, scopeOn: () => (id) => scope?.on(id) ?? false, toggleMany, registerGoalJob, goalJobs }
  return active
}
