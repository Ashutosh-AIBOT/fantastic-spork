import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { BOARD_USERS } from '../../shared/system'

export type LeaderKind = 'life' | 'money' | 'business' | 'study' | 'overview' | 'funding' | 'growth' | 'team'
export interface LeaderEntry { year: number; kind: LeaderKind; title: string; source: string; note?: string }
export interface LeaderFact { kind: LeaderKind; title: string; source: string }
export interface LeaderPerson {
  name: string; role: string; country: string; wikidata: string; wikipedia: string | null; about: string; aboutSource: string | null
  handles: Record<string, string>; timeline: LeaderEntry[]; facts: LeaderFact[]
}
export interface LeaderField { key: string; title: string; about: string; people: Array<{ slug: string; name: string; role: string; country: string; domain: number }> }
export interface LeadersFile { fields: LeaderField[]; people: Record<string, LeaderPerson> }

/** The packaged app has the file beside its resources; in dev the project folder is used (same as the sources file). */
const roots = [(process as NodeJS.Process & { resourcesPath?: string }).resourcesPath, process.cwd()].filter((r): r is string => Boolean(r))
const fileOf = (name: string): string => { const all = roots.map((r) => join(r, 'resources', name)); return all.find((f) => existsSync(f)) ?? all[0]! }
const cache = new Map<string, LeadersFile>()
const read = (file: string): LeadersFile => { try { return JSON.parse(readFileSync(file, 'utf8')) as LeadersFile } catch { return { fields: [], people: {} } } }

/** Main-process only. The researched people, loaded once on first use (an empty file when nothing was researched yet). */
export function loadLeaders(file: string = fileOf('world-leaders.json')): LeadersFile {
  let f = cache.get(file); if (!f) { f = read(file); cache.set(file, f) }
  return f
}
/** The researched companies of World Companies (the same shape: a field is an industry, a person is a company). */
export const loadCompanies = (file: string = fileOf('world-companies.json')): LeadersFile => loadLeaders(file)
/** The websites of the Jobs Scrapper and the Leads Scrapper (the same shape: a field is a kind of source, a person is a website). */
export const loadJobs = (file: string = fileOf('world-jobs.json')): LeadersFile => loadLeaders(file)
export const loadLeads = (file: string = fileOf('world-leads.json')): LeadersFile => loadLeaders(file)
/** How each website of the Jobs / Leads Scrapper is read: its name, kind (api, feed, ats, link), reader name or feed address (`ref`) and page. */
export interface BoardSiteRec { name: string; kind: string; ref: string; url: string }
export const jobSites = (): Record<string, BoardSiteRec> => loadJobs().people as unknown as Record<string, BoardSiteRec>
export const leadSites = (): Record<string, BoardSiteRec> => loadLeads().people as unknown as Record<string, BoardSiteRec>
/** The tree and websites of any board user by its id prefix (`tr`, `es`, `mk`, `cn`, `jb`, `ld`). */
export const loadBoard = (prefix: string): LeadersFile => loadLeaders(fileOf(BOARD_USERS.find((b) => b.prefix === prefix)?.file ?? `world-${prefix}.json`))
export const boardSites = (prefix: string): Record<string, BoardSiteRec> => loadBoard(prefix).people as unknown as Record<string, BoardSiteRec>
/** The data of a website by the start of its id: `wl-` World Leaders, `wc-` World Companies. */
export const dataOf = (prefix: string): LeadersFile => (prefix === 'wc' ? loadCompanies() : loadLeaders())
