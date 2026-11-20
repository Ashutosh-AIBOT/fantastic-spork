import type { CollectionsResult, ScrapingLink, ScrapingSite, ScrapingToggleRequest, ScrapingView } from '../../shared/contracts/collections'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { buildIndex, siteOn, summarize, toggle, type Overrides, type ScopeIndex } from '../../shared/scraping'
import { setPower } from '../../shared/powers'
import { DOMAINS } from '../../All-Scrapping/catalog.generated'
import { loadSources, registry } from '../../All-Scrapping/tester-website-scrapers/shared-website-scraper'
import { cleanSection } from '../../shared/system'
import type { MonitorStore } from '../dashboard/monitor-store'
import type { SystemCards } from '../system/system-cards'

type Store = Pick<MonitorStore, 'listProjects' | 'upsertProject'>

let cached: ScopeIndex | undefined
/** The registry's groups, domains and sites, built once. */
export const scopeIndex = (): ScopeIndex => (cached ??= buildIndex(DOMAINS, registry.sites))

/** How many links a website has in the sources, and whether any is an India source. Empty when the sources file is not there. */
export function siteFacts(id: string): { links: number; india: boolean } {
  try { const s = loadSources(id); return { links: s.length, india: s.some((x) => x.india) } } catch { return { links: 0, india: false } }
}

/** The website's link inside one section of its sources (its homepage when it has none there). */
const sectionUrl = (id: string, section: string, home: string): string => { try { return loadSources(id).find((x) => cleanSection(x.section) === section)?.url ?? home } catch { return home } }

const ok = <T>(value: T): CollectionsResult<T> => ({ ok: true, value })
const fail = (err: unknown): CollectionsResult<never> => ({ ok: false, error: err instanceof Error ? err.message : String(err) })
const KEY = /^(g:\d{2}|d:\d{3}|s:[a-z0-9-]+)$/

const viewOf = (project: DashboardProject, system?: SystemCards): ScrapingView => {
  const overrides: Overrides = project.scraping?.overrides ?? {}
  if (system?.has(project.id)) {
    // A system card counts only the websites of its own section.
    const ids = system.siteIds(project.id)
    return { projectId: project.id, overrides, groups: {}, domains: { [system.domain(project.id)]: { on: ids.filter((id) => overrides[`s:${id}`] === 'on').length, total: ids.length } } }
  }
  return { projectId: project.id, overrides, ...summarize(overrides, scopeIndex()) }
}

/** The websites of the cards' scraping tree: which are on, and how each domain and group is doing. */
export function createScrapingHandlers(store: Store, onChanged: (p: DashboardProject) => void, system?: SystemCards) {
  const find = async (projectId: unknown): Promise<DashboardProject> => {
    if (system?.has(projectId)) return system.project(projectId as string)
    const project = (await store.listProjects()).find((p) => p.id === projectId)
    if (!project) throw new Error('This project no longer exists.')
    return project
  }
  return {
    async view(projectId: string): Promise<CollectionsResult<ScrapingView>> {
      try { return ok(viewOf(await find(projectId), system)) } catch (e) { return fail(e) }
    },
    async sites({ projectId, domain }: { projectId: string; domain: number }): Promise<CollectionsResult<ScrapingSite[]>> {
      try {
        const o = (await find(projectId)).scraping?.overrides ?? {}
        const index = scopeIndex()
        const mine = system?.has(projectId) ? new Set(system.siteIds(projectId)) : null
        return ok(registry.sites.filter((s) => (mine ? mine.has(s.id) : s.domain === domain && index.domainOfSite.has(s.id)))
          .map((s) => ({ id: s.id, name: s.name, host: s.host, status: s.status, on: mine ? o[`s:${s.id}`] === 'on' : siteOn(o, index, s.id), ...siteFacts(s.id), ...(mine ? { url: sectionUrl(s.id, system!.section(projectId), s.url) } : {}) })))
      } catch (e) { return fail(e) }
    },
    async links(siteId: string): Promise<CollectionsResult<ScrapingLink[]>> {
      try { return ok(loadSources(String(siteId)).map((x) => ({ name: x.name, url: x.url, use: x.use, section: x.section, india: x.india }))) } catch (e) { return fail(e) }
    },
    async toggle(req: ScrapingToggleRequest): Promise<CollectionsResult<ScrapingView>> {
      try {
        if (typeof req?.key !== 'string' || !KEY.test(req.key)) throw new Error('That is not a website, domain or group.')
        const project = await find(req.projectId)
        const index = scopeIndex()
        if (system?.has(project.id)) {
          // A system card keeps one choice per website of its section: a domain or group switch means all of those.
          const o = project.scraping?.overrides ?? {}; const on = req.on === true
          const next = req.key.startsWith('s:') ? { ...o, [req.key]: on ? 'on' as const : 'off' as const } : Object.fromEntries(system.siteIds(project.id).map((id) => [`s:${id}`, on ? 'on' as const : 'off' as const]))
          const saved = { ...project, scraping: { overrides: next } }
          await system.save(saved)
          return ok(viewOf(saved, system))
        }
        const overrides = toggle(project.scraping?.overrides ?? {}, index, req.key, req.on === true)
        // A domain has one power (`domain-NNN`): on while any of its websites is on, so the folder counts and the agent see the same thing.
        const sum = summarize(overrides, index)
        let powers = project.powers ?? {}
        const now = new Date()
        for (const d of DOMAINS) if (Boolean(powers[d.id]?.enabled) !== ((sum.domains[d.n]?.on ?? 0) > 0)) powers = setPower(powers, d.id, (sum.domains[d.n]?.on ?? 0) > 0, now)
        const next = { ...project, powers, scraping: { overrides } }
        await store.upsertProject({ project: next })
        onChanged(next)
        return ok(viewOf(next))
      } catch (e) { return fail(e) }
    }
  }
}
