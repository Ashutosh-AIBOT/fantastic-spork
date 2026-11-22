import { cleanSection, userById, systemCardId, type SystemCardInfo, type SystemUser, type SystemWorkspace, BOARD_USERS, type BoardUser } from '../../shared/system'
import { loadBoard, loadCompanies, loadJobs, loadLeaders, loadLeads, type LeadersFile } from '../../All-Scrapping/shared-leader-readers'
import { loadSources, registry } from '../../All-Scrapping/tester-website-scrapers/shared-website-scraper'
import type { SystemCardData, SystemData } from './system-tree'

/**
 * World Leaders from the researched people: one workspace for each field, one profile for each person (named as the person), and for each person one card for every section of their websites
 * (life story, business, studies, social media, news). A person is a "domain" numbered from 1000 (the number inside each source id), so a card's websites are found the same way as Domains-Lord's.
 */
type Kind = { prefix: string; user: SystemUser; ws: string }
const LEADERS: Kind = { prefix: 'wl-', user: userById('world-leaders'), ws: 'ws-wl-' }
const COMPANIES: Kind = { prefix: 'wc-', user: userById('world-companies'), ws: 'ws-wc-' }
const JOBS: Kind = { prefix: 'jb-', user: userById('jobs-scrapper'), ws: 'ws-jb-' }
const LEADS: Kind = { prefix: 'ld-', user: userById('leads-scrapper'), ws: 'ws-ld-' }

export function buildLeadersData(leaders: LeadersFile = loadLeaders(), sourcesOf: (siteId: string) => Array<{ id: string; section: string }> = loadSources, sites: ReadonlyArray<{ id: string; kind: string }> = registry.sites, kind: Kind = LEADERS): SystemData {
  const bySection = new Map<string, Set<string>>() // `${domain}|${section}` -> row ids
  for (const s of sites) {
    if (s.kind !== 'source' || !s.id.startsWith(kind.prefix)) continue
    let rows: Array<{ id: string; section: string }> = []
    try { rows = sourcesOf(s.id) } catch { rows = [] }
    for (const r of rows) { const n = Number(/-(\d+)-\d+$/.exec(r.id)?.[1] ?? NaN); if (Number.isNaN(n)) continue; const k = `${n}|${r.section}`; if (!bySection.has(k)) bySection.set(k, new Set()); bySection.get(k)!.add(r.id) }
  }
  const workspaces: SystemWorkspace[] = []; const cards = new Map<string, SystemCardData>()
  leaders.fields.forEach((f, i) => {
    const ws: SystemWorkspace = { id: `${kind.ws}${String(i + 1).padStart(2, '0')}`, name: f.title, group: i + 1, cards: [] }; workspaces.push(ws)
    for (const p of f.people) {
      const mine = [...bySection].filter(([k]) => Number(k.split('|')[0]) === p.domain).map(([k, ids]) => ({ section: k.slice(k.indexOf('|') + 1), ids: [...ids].sort() })).sort((a, b) => a.section.localeCompare(b.section, 'en', { numeric: true }))
      for (const m of mine) {
        const info: SystemCardInfo = { id: systemCardId(p.domain, m.section), name: `${p.name} · ${cleanSection(m.section)}`, domain: p.domain, domainName: p.name, section: cleanSection(m.section), sites: m.ids.length }
        if (cards.has(info.id)) continue
        cards.set(info.id, { ...info, siteIds: m.ids }); ws.cards.push(info)
      }
    }
  })
  return { tree: { user: kind.user, workspaces, cards: cards.size }, cards }
}

/** World Companies: the same, with a workspace for each industry, a profile for each company and its five cards; a company is a domain numbered from 2000. */
export const buildCompaniesData = (companies: LeadersFile = loadCompanies(), sourcesOf?: (siteId: string) => Array<{ id: string; section: string }>, sites?: ReadonlyArray<{ id: string; kind: string }>): SystemData => buildLeadersData(companies, sourcesOf, sites, COMPANIES)

/** Jobs Scrapper and Leads Scrapper: a workspace for each kind of source, a profile for each website, a card for each section; a website is a domain numbered from 3000 (jobs) or 4000 (leads). */
export const buildJobsData = (file: LeadersFile = loadJobs(), sourcesOf?: (siteId: string) => Array<{ id: string; section: string }>, sites?: ReadonlyArray<{ id: string; kind: string }>): SystemData => buildLeadersData(file, sourcesOf, sites, JOBS)
export const buildLeadsData = (file: LeadersFile = loadLeads(), sourcesOf?: (siteId: string) => Array<{ id: string; section: string }>, sites?: ReadonlyArray<{ id: string; kind: string }>): SystemData => buildLeadersData(file, sourcesOf, sites, LEADS)

/** Any board user (Trending, Events, Market, Country News, ...): the same tree from its own file. */
export const buildBoardData = (b: BoardUser, file?: LeadersFile, sourcesOf?: (siteId: string) => Array<{ id: string; section: string }>, sites?: ReadonlyArray<{ id: string; kind: string }>): SystemData =>
  buildLeadersData(file ?? loadBoard(b.prefix), sourcesOf, sites, { prefix: `${b.prefix}-`, user: userById(b.id), ws: `ws-${b.prefix}-` })
export const BOARD_IDS = BOARD_USERS.map((b) => b.id)
