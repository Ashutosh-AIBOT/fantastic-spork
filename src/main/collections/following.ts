import type { CollectionsResult, FeedItem, ScrapingAskRequest, ScrapingFeed, ScrapingFeedRequest } from '../../shared/contracts/collections'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { ask, siteOn, summarize } from '../../shared/scraping'
import { DOMAINS } from '../../All-Scrapping/catalog.generated'
import { registry, type ScraperService } from '../../All-Scrapping/tester-website-scrapers/shared-website-scraper'
import type { MonitorStore } from '../dashboard/monitor-store'
import type { SystemCards } from '../system/system-cards'
import { cardFacts } from './card-facts'
import { scopeIndex } from './scraping-handlers'

export interface FollowingDeps {
  store: Pick<MonitorStore, 'listProjects'> & { listAllProjects?: () => Promise<DashboardProject[]> }
  service: () => ScraperService | null
  /** Is this website switched on for reading (Settings → Domain scrapers)? */
  scopeOn: () => (siteId: string) => boolean
  toggle: (projectId: string, key: string, on: boolean) => Promise<unknown>
  now?: () => number
  /** The system users' cards (Domains-Lord): found by their id like any card. */
  system?: SystemCards
  /** The person's AI: with it the card's agent answers from the card's facts; without it the plain answers are used. */
  chat?: (messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, projectId?: string) => Promise<string | null>
}

const DAY = 86_400_000
const ok = <T>(value: T): CollectionsResult<T> => ({ ok: true, value })
const fail = (e: unknown): CollectionsResult<never> => ({ ok: false, error: e instanceof Error ? e.message : String(e) })
const nameOf = new Map(registry.sites.map((s) => [s.id, s.name]))

/** What a card follows: the stored items of its websites (newest first) and the card's agent that answers questions about them. */
export function createFollowing(deps: FollowingDeps) {
  const now = deps.now ?? Date.now
  const find = async (id: unknown): Promise<DashboardProject> => {
    if (deps.system?.has(id)) return deps.system.project(id as string)
    const p = (await (deps.store.listAllProjects ?? deps.store.listProjects).call(deps.store)).find((x) => x.id === id) // any world: the planet's agent asks cards of every one
    if (!p) throw new Error('This project no longer exists.')
    return p
  }
  const followed = (p: DashboardProject): string[] => { const o = p.scraping?.overrides ?? {}; return [...scopeIndex().domainOfSite.keys()].filter((id) => siteOn(o, scopeIndex(), id)) }

  async function feed(p: DashboardProject, req: Omit<ScrapingFeedRequest, 'projectId'>): Promise<ScrapingFeed> {
    const svc = deps.service(); const index = scopeIndex()
    const ids = followed(p).filter((id) => req.domain === undefined || index.domainOfSite.get(id) === req.domain)
    const all: FeedItem[] = []
    if (svc) for (let i = 0; i < ids.length; i += 40) {
      await Promise.all(ids.slice(i, i + 40).map(async (id) => {
        for (const it of await svc.items(id)) all.push({ title: it.title, url: it.url, site: nameOf.get(id) ?? id, siteId: id, domain: index.domainOfSite.get(id) ?? 0, at: it.publishedAt ?? it.fetchedAt, isNew: now() - Date.parse(it.fetchedAt) < DAY, ...(it.metric ? { metric: it.metric } : {}), ...(it.rank ? { rank: it.rank } : {}), ...(it.tag ? { tag: it.tag } : {}) })
      }))
    }
    const words = (req.q ?? '').toLowerCase().split(/\s+/).filter(Boolean)
    const hit = all.filter((i) => words.every((w) => `${i.title} ${i.site}`.toLowerCase().includes(w)))
    const day = (i: FeedItem): string => i.at.slice(0, 10)
    const newestOf = (list: FeedItem[]): FeedItem[] => { const top = new Map<string, string>(); for (const i of list) { const k = `${i.siteId}|${i.tag ?? ''}`; if (day(i) > (top.get(k) ?? '')) top.set(k, day(i)) } return list.filter((i) => day(i) === top.get(`${i.siteId}|${i.tag ?? ''}`)) }
    const shown = req.ranked ? newestOf(hit.filter((i) => i.rank)).sort((a, b) => a.siteId.localeCompare(b.siteId) || (a.tag ?? '').localeCompare(b.tag ?? '') || (a.rank ?? 0) - (b.rank ?? 0)) : hit.filter((i) => !req.newOnly || i.isNew).sort((a, b) => b.at.localeCompare(a.at))
    return { items: shown.slice(0, Math.min(200, req.limit ?? 50)), total: hit.length, newToday: hit.filter((i) => i.isNew).length, followed: ids.length }
  }

  return {
    async feed(req: ScrapingFeedRequest): Promise<CollectionsResult<ScrapingFeed>> {
      try { return ok(await feed(await find(req?.projectId), req ?? ({} as ScrapingFeedRequest))) } catch (e) { return fail(e) }
    },
    async ask(req: ScrapingAskRequest): Promise<CollectionsResult<string>> {
      try {
        const p = await find(req?.projectId); const index = scopeIndex()
        const sum = summarize(p.scraping?.overrides ?? {}, index)
        const doms = Object.values(sum.domains)
        return ok(await ask(String(req.message ?? ''), {
          domains: DOMAINS, sites: registry.sites.filter((s) => index.domainOfSite.has(s.id)),
          overview: () => { if (deps.system?.has(p.id)) { const ids = deps.system.siteIds(p.id); const o = p.scraping?.overrides ?? {}; return { on: ids.filter((id) => o[`r:${id}`] === 'on').length, total: ids.length, domains: 1 } } return { on: doms.reduce((a, c) => a + c.on, 0), total: doms.reduce((a, c) => a + c.total, 0), domains: doms.filter((c) => c.on > 0).length } },
          latest: async (o) => { const f = await feed(p, o); return { total: f.total, newToday: f.newToday, items: f.items.map((i) => ({ title: i.title, url: i.url, site: i.site, fetchedAt: i.at, ...(i.rank ? { rank: i.rank } : {}), ...(i.metric ? { metric: i.metric } : {}), ...(i.tag ? { tag: i.tag } : {}) })) } },
          failing: async () => {
            const svc = deps.service(); if (!svc) return []
            const mine = new Set(followed(p)); const out: Array<{ name: string; why: string }> = []
            for (const n of new Set([...mine].map((id) => index.domainOfSite.get(id)!))) for (const r of await svc.listDomain(n)) if (mine.has(r.id) && (r.health.health === 'broken' || r.health.health === 'blocked')) out.push({ name: r.name, why: r.health.reason ?? r.health.health })
            return out
          },
          refresh: async (domain) => {
            const svc = deps.service(); const on = deps.scopeOn()
            const ids = followed(p).filter((id) => (domain === null || index.domainOfSite.get(id) === domain) && on(id))
            return { queued: svc ? svc.refresh(ids) : 0, notOn: ids.length === 0 && followed(p).length > 0 }
          },
          unfollow: async (id) => { await deps.toggle(p.id, `s:${id}`, false) },
          explain: deps.chat ? async (question) => {
            try {
              const facts = await cardFacts(p, deps.system?.has(p.id) ? deps.system.siteIds(p.id) : [], { svc: deps.service(), feed: (r) => feed(p, r), now: now() })
              return await deps.chat!([{ role: 'system', content: `You are Xomni, the agent of one card of the app. Answer ONLY from the facts below, in short plain sentences; if they do not say, say you do not know. Give the links of items you mention. Say plainly when a website is not read and why. Never invent items, numbers or dates.\n\n${facts}` }, { role: 'user', content: question.slice(0, 1000) }], p.id) // the card's own key first, then the global key
            } catch { return null }
          } : undefined
        }))
      } catch (e) { return fail(e) }
    }
  }
}

/** Every website some card follows (the scheduler reads these first). */
export function followedByAny(projects: readonly DashboardProject[]): Set<string> {
  const index = scopeIndex(); const out = new Set<string>()
  for (const p of projects) { const o = p.scraping?.overrides; if (!o || Object.keys(o).length === 0) continue; for (const id of index.domainOfSite.keys()) if (siteOn(o, index, id)) out.add(id) }
  return out
}
