import type { CollectionsResult, ScrapingLink, ScrapingSite, ScrapingToggleRequest, ScrapingView } from '../../shared/contracts/collections'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { buildIndex, rowOn, summarize, toggle, type Overrides, type ScopeIndex } from '../../shared/scraping'
import { setPower } from '../../shared/powers'
import { DOMAINS } from '../../All-Scrapping/catalog.generated'
import { loadBoard, loadCompanies, loadLeaders } from '../../All-Scrapping/shared-leader-readers'
import { BOARD_USERS, userById } from '../../shared/system'
import { hintOf, loadSources, modeOf, registry } from '../../All-Scrapping/tester-website-scrapers/shared-website-scraper'
import type { MonitorStore } from '../dashboard/monitor-store'
import type { SystemCards } from '../system/system-cards'

type Store = Pick<MonitorStore, 'listProjects' | 'upsertProject'>

let cached: ScopeIndex | undefined
const domainOfRow = (rowId: string): number => Number(/-(\d+)-\d+$/.exec(rowId)?.[1] ?? NaN)

/** One row of the sources: a name with its link, in one section of one domain. */
export interface RowMeta { id: string; host: string; name: string; url: string; section: string; india: boolean; domain: number }
const metas = new Map<string, RowMeta>()
export const rowMetaOf = (rowId: string): RowMeta | undefined => { scopeIndex(); return metas.get(rowId) }

/** Every row of the sources and every domain each website has links in. Empty when the sources file is not there. */
function readRows(): { membership: Map<string, number[]>; rows: RowMeta[] } {
  const membership = new Map<string, number[]>(); const rows: RowMeta[] = []
  for (const s of registry.sites) {
    if (s.kind !== 'source') continue
    try {
      const mine = loadSources(s.id).map((r) => ({ id: r.id, host: s.id, name: r.name, url: r.url, section: r.section, india: Boolean(r.india), domain: domainOfRow(r.id) })).filter((r) => !Number.isNaN(r.domain) && r.domain >= 0)
      if (mine.length) { membership.set(s.id, [...new Set(mine.map((r) => r.domain))]); rows.push(...mine) }
    } catch { /* no sources file: the website stays in its home domain */ }
  }
  return { membership, rows }
}

/** The registry's groups, domains, websites and rows, built once. A website with links in several domains is in each of them; every row is controlled on its own. */
export const scopeIndex = (): ScopeIndex => {
  if (cached) return cached
  const { membership, rows } = readRows()
  for (const r of rows) metas.set(r.id, r)
  // The people of World Leaders and the companies of World Companies are domains too (numbered from 1000, in groups after the knowledge domains), so their websites are switched and scheduled like any other.
  const people = [...loadLeaders().fields.flatMap((f) => f.people.map((p) => ({ n: p.domain, group: `World Leaders: ${f.title}` }))), ...loadCompanies().fields.flatMap((f) => f.people.map((p) => ({ n: p.domain, group: `World Companies: ${f.title}` }))), ...BOARD_USERS.flatMap((b) => loadBoard(b.prefix).fields.flatMap((f) => f.people.map((p) => ({ n: p.domain, group: `${userById(b.id).name}: ${f.title}` }))))]
  return (cached = buildIndex([...DOMAINS, ...people], registry.sites, membership, rows))
}

/** How many links a website has in the sources, and whether any is an India source. Empty when the sources file is not there. */
export function siteFacts(id: string): { links: number; india: boolean } {
  try { const s = loadSources(id); return { links: s.length, india: s.some((x) => x.india) } } catch { return { links: 0, india: false } }
}

/** What is known by hand about a website: what it really gives, or why it is not read. */
const hintFacts = (siteId: string): { note?: string; reason?: string } => { const h = hintOf(siteId); return { ...(h?.note ? { note: h.note } : {}), ...(h?.reason ? { reason: h.reason } : {}) } }
const ok = <T>(value: T): CollectionsResult<T> => ({ ok: true, value })
const fail = (err: unknown): CollectionsResult<never> => ({ ok: false, error: err instanceof Error ? err.message : String(err) })
export const KEY = /^(g:\d{2}|d:\d{3,5}|[sr]:[a-z0-9-]+)$/

const viewOf = (project: DashboardProject, system?: SystemCards): ScrapingView => {
  const overrides: Overrides = project.scraping?.overrides ?? {}
  if (system?.has(project.id)) {
    // A system card counts only the websites of its own section.
    const ids = system.siteIds(project.id)
    return { projectId: project.id, overrides, groups: {}, domains: { [system.domain(project.id)]: { on: ids.filter((id) => overrides[`r:${id}`] === 'on').length, total: ids.length } } }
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
        // Every row of the sources in this domain is one item with its own switch (a card of the system: the rows of its own section).
        const ids = system?.has(projectId) ? system.siteIds(projectId) : index.rowsOfDomain?.get(domain) ?? []
        const status = new Map(registry.sites.map((s) => [s.id, s.status]))
        return ok(ids.map((id) => rowMetaOf(id)).filter((r): r is RowMeta => Boolean(r)).map((r) => ({ id: r.id, key: `r:${r.id}`, name: r.name, host: r.host, status: status.get(r.host) ?? 'pending', mode: modeOf({ id: r.host, domain }), ...hintFacts(r.host), on: system?.has(projectId) ? o[`r:${r.id}`] === 'on' : rowOn(o, index, r.id), links: 1, india: r.india, url: r.url, section: r.section })))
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
          const next = req.key.startsWith('r:') ? { ...o, [req.key]: on ? 'on' as const : 'off' as const } : Object.fromEntries(system.siteIds(project.id).map((id) => [`r:${id}`, on ? 'on' as const : 'off' as const]))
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
