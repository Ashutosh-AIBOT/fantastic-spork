/** Scraper Controller: which families of scrapers each profile lets its agents read, keep and filter. */
export const FAMILIES = [
  { id: 'jobs', title: 'Jobs scrapers', icon: '💼', about: 'Job boards and company career pages. Feeds Best jobs.' },
  { id: 'companies', title: 'Company info', icon: '🏢', about: 'Company directories, funding and hiring signals.' },
  { id: 'events', title: 'Events info', icon: '📅', about: 'Hackathons, conferences, tenders and deadlines.' },
  { id: 'leads', title: 'Leads', icon: '🧲', about: 'Freelance work, bounties and requests for help.' },
  { id: 'news', title: 'News & domains', icon: '📰', about: 'News, research and domain sites. Feeds Today news.' }
] as const
export type FamilyId = (typeof FAMILIES)[number]['id']

/** The family of a scraper site by its id, using the prefixes of the system users (`shared/system/board-users.ts`): `jb-` jobs, `ld-` leads, `wc-` World Companies, `es-` events; a site the registry calls a job site is a jobs site; everything else (news, trending, market, country news, leaders) is news. */
export function familyOf(siteId: string, kind?: 'job' | 'source'): FamilyId {
  if (siteId.startsWith('jb-') || kind === 'job') return 'jobs'
  if (siteId.startsWith('ld-')) return 'leads'
  if (siteId.startsWith('wc-')) return 'companies'
  if (siteId.startsWith('es-')) return 'events'
  return 'news'
}

export interface JobPrefs { roles: string[]; minYears: number; maxYears: number; remoteOnly: boolean; skipWords: string[]; places: string[] }
/** `agent`: after the free rules, one agent call may judge the best candidates (off until the owner switches it on; it stops at the day's token budget). */
export interface LearningPrefs { times: string[]; tokenBudget: number; agent: boolean }
/** Portals the scrapers read twice: a custom reader (`arbeitnow`) and a generic copy (`jb-arbeitnow`). Only the custom reader is kept switched on. */
export const DUPLICATE_PORTALS: readonly string[] = ['jb-arbeitnow', 'jb-himalayas', 'jb-internshala', 'jb-jobicy']
export interface ProfileControl { /** Also read the other job sites that have never run (about 480). Off until the owner has seen the speed. */ moreJobSites: boolean; families: Record<FamilyId, boolean>; grants: string[]; learning: LearningPrefs; jobs: JobPrefs }
export const DEFAULT_TIMES = ['07:30', '11:30', '15:30', '19:30', '22:30']
export const DEFAULT_JOBS: JobPrefs = { roles: [], minYears: 0, maxYears: 1, remoteOnly: false, skipWords: [], places: [] }
export const OWNER_ID = 'vp-person-ashutosh'
/** The system-controlled profile (the WorldEScrapers world): the scrapers' own profile. */
export const SYSTEM_ID = 'vp-person-system-controlled'

import { ALL_ROLES } from './job-roles'

/** The settings of a person with nothing saved: all families off, except the owner, who keeps Jobs and News on (so nothing that works today disappears) and starts with the roles of roles-list.txt at 0-1 years. Everyone else starts with no job filter until they choose one. */
export function defaultControl(personId: string): ProfileControl {
  const on = personId === OWNER_ID
  const more = false
  if (personId === SYSTEM_ID) return { moreJobSites: more, families: { jobs: true, companies: true, events: true, leads: true, news: true }, grants: [], learning: { times: [...DEFAULT_TIMES], tokenBudget: 20_000, agent: false }, jobs: { ...DEFAULT_JOBS, maxYears: 40 } } // the profile that IS the scrapers: everything on, so a grant to it opens everything
  return { moreJobSites: more, families: { jobs: on, companies: false, events: false, leads: false, news: on }, grants: [], learning: { times: [...DEFAULT_TIMES], tokenBudget: 20_000, agent: false }, jobs: on ? { ...DEFAULT_JOBS, roles: [...ALL_ROLES] } : { ...DEFAULT_JOBS, maxYears: 40 } }
}

const clean = (v: unknown, n: number): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map((x) => x.trim().slice(0, 80)).filter(Boolean).slice(0, n) : [])
const num = (v: unknown, d: number, lo: number, hi: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d)

/** Applies a patch from the page or an agent to a person's settings: only known fields, clamped; never trusts the shape. */
export function applyPatch(base: ProfileControl, patch: unknown): ProfileControl {
  const p = (patch && typeof patch === 'object' ? patch : {}) as Record<string, Record<string, unknown> | unknown[] | undefined>
  const out: ProfileControl = { ...base, families: { ...base.families }, learning: { ...base.learning }, jobs: { ...base.jobs } }
  if (p.families && !Array.isArray(p.families)) for (const f of FAMILIES) if (typeof p.families[f.id] === 'boolean') out.families[f.id] = p.families[f.id] as boolean
  const more = (patch as { moreJobSites?: unknown } | null)?.moreJobSites; if (typeof more === 'boolean') out.moreJobSites = more
  if (Array.isArray(p.grants)) out.grants = clean(p.grants, 10)
  const l = p.learning as Record<string, unknown> | undefined
  if (l) { const t = clean(l.times, 8).filter((x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(x)); if (Array.isArray(l.times)) out.learning.times = t.length ? [...new Set(t)].sort() : base.learning.times; if (l.tokenBudget !== undefined) out.learning.tokenBudget = num(l.tokenBudget, base.learning.tokenBudget, 0, 1_000_000); if (typeof l.agent === 'boolean') out.learning.agent = l.agent }
  const j = p.jobs as Record<string, unknown> | undefined
  if (j) {
    if (Array.isArray(j.roles)) out.jobs.roles = clean(j.roles, 200)
    if (j.minYears !== undefined) out.jobs.minYears = num(j.minYears, base.jobs.minYears, 0, 40)
    if (j.maxYears !== undefined) out.jobs.maxYears = num(j.maxYears, base.jobs.maxYears, 0, 40)
    if (out.jobs.maxYears < out.jobs.minYears) out.jobs.maxYears = out.jobs.minYears
    if (typeof j.remoteOnly === 'boolean') out.jobs.remoteOnly = j.remoteOnly
    if (Array.isArray(j.skipWords)) out.jobs.skipWords = clean(j.skipWords, 50)
    if (Array.isArray(j.places)) out.jobs.places = clean(j.places, 30)
  }
  return out
}

/** The person a card belongs to: `vp-<slug>-…` cards belong to that person, every other card to the laptop's owner. */
export const personOfCardId = (cardId: string): string => { const m = /^vp-([a-z]+)-/.exec(cardId); return m && m[1] !== 'person' ? `vp-person-${m[1]}` : OWNER_ID }

/** The site ids a person's agents may read: the families they switched on, plus the families switched on by profiles that granted them access (`grants` lists the profiles this person may read). */
export function allowedSites(personId: string, controls: Readonly<Record<string, ProfileControl>>, siteIds: readonly string[], kindOf: (id: string) => 'job' | 'source' | undefined = () => undefined): string[] {
  const mine = controls[personId] ?? defaultControl(personId)
  const sources = [mine, ...mine.grants.map((g) => controls[g] ?? defaultControl(g))]
  const on = new Set<FamilyId>(); for (const c of sources) for (const f of FAMILIES) if (c.families[f.id]) on.add(f.id)
  return siteIds.filter((id) => on.has(familyOf(id, kindOf(id))))
}

/** What the Scraper Controller pages show for one person. */
export interface ControlView { personId: string; control: ProfileControl; families: Array<{ id: FamilyId; title: string; icon: string; about: string; on: boolean; /** Sites of this family the scrapers can read (not link-only), how many of them are switched on in the scrapers' scope, and whether the switch rolls them out by itself. */ readable: number; inScope: number; auto: boolean; sites: number; ran: number; itemsToday: number; newToday: number; failedToday: number; lastAt: number | null }>; people: string[] }

export interface JobsDay { day: string; runs: number; sites: number; read: number; fresh: number; failed: number; avgSec: number; matching: number }
export interface JobsReport { sitesRan: number; registrySites: number; neverRun: number; distinctJobs: number; days: JobsDay[]; /** The wall-clock span of the busiest pass: first to last run of a day. */ longestPassMin: number }
