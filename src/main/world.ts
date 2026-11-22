/** Which world is chosen in the Observatory: Earthly Being (`earth`), WorldEScrapers (`system`, items with ids `sys-`) or Voids Plans (`void-plans`, workspaces with ids `vp-`; its profiles and cards belong to such a workspace). Every list shows one world only; the shared catalogs (Add Power, domains, countries) are the same in all. */
export type World = 'earth' | 'system' | 'void-plans'
let current: World = 'earth'
/** Inside a world there are two separate spaces: the working spaces (Working Space) and the person's own companies (My Companies). A company made in the companies space has an id with `mc-` after the world's prefix; its profiles and cards belong to it, so each space lists only its own. */
export type Space = 'workspace' | 'companies'
let currentSpace: Space = 'workspace'
export const spaceNow = (): Space => currentSpace
/** Returns true when the choice changed. */
export function setSpace(s: Space): boolean { const changed = currentSpace !== s; currentSpace = s; return changed }
export const asSpace = (v: unknown): Space => (v === 'companies' ? 'companies' : 'workspace')
export const COMPANIES_MARK = 'mc-'

export const worldNow = (): World => current
/** Returns true when the choice changed. */
export function setWorld(w: World): boolean { const changed = current !== w; current = w; return changed }
export const asWorld = (v: unknown): World => (v === 'system' || v === 'void-plans' ? v : 'earth')

export const VOID_PLANS_PREFIX = 'vp-'
/** In Voids Plans every person has workspaces, profiles and cards of their own: their ids carry the person's key right after the prefix (`vp-<person>-...`, `vp-mc-<person>-...`), and only the chosen person's are listed. */
let currentPerson: string | null = null
export const personNow = (): string | null => currentPerson
/** Returns true when the choice changed. */
export function setPerson(key: string | null): boolean { const changed = currentPerson !== key; currentPerson = key; return changed }
/** The key a person's items carry: the hand-written people by their slug (`thiago`), the others by the start of their id. */
export const personKey = (person: { id: string }, slug?: string): string => slug ?? `p${person.id.replace(/[^a-z0-9]/gi, '').slice(0, 10).toLowerCase()}`
/** Whose item it is inside Voids Plans (the token after `vp-` and the optional `mc-`), or null for anything that belongs to no person. */
export function personOf(item: { id: string; companyId?: string | null }): string | null {
  const key = item.companyId ?? item.id
  if (!key.startsWith(VOID_PLANS_PREFIX)) return null
  const rest = key.slice(VOID_PLANS_PREFIX.length); const token = (rest.startsWith(COMPANIES_MARK) ? rest.slice(COMPANIES_MARK.length) : rest).split('-')[0]
  return token || null
}
/** Inside the system's world there are two users: Domains-Lord (the websites of the knowledge domains) and World Leaders (a workspace for each field, a profile for each person); only the chosen one's items are shown. */
export type SystemUser = 'domains-lord' | 'world-leaders' | 'world-companies' | 'jobs-scrapper' | 'leads-scrapper'
let currentUser: SystemUser = 'domains-lord'
export const systemUserNow = (): SystemUser => currentUser
/** Returns true when the choice changed. */
export function setSystemUser(u: SystemUser): boolean { const changed = currentUser !== u; currentUser = u; return changed }
export const asSystemUser = (v: unknown): SystemUser => (v === 'world-leaders' || v === 'world-companies' || v === 'jobs-scrapper' || v === 'leads-scrapper' ? v : 'domains-lord')
/** World Leaders items: its workspaces `sys-co-wl-`, profiles `sys-pr-wl-`, observers `sys-ob-wl-`, and its cards (a person is a domain numbered from 1000: `sys-1000-...`). */
const isLeadersId = (id: string): boolean => /^sys-(co|pr|ob)-wl-/.test(id) || /^sys-1\d{3}-/.test(id)
/** World Companies items: `sys-co-wc-`, `sys-pr-wc-`, `sys-ob-wc-`, and its cards (a company is a domain numbered from 2000: `sys-2000-...`). */
const isCompaniesId = (id: string): boolean => /^sys-(co|pr|ob)-wc-/.test(id) || /^sys-2\d{3}-/.test(id)
/** Jobs Scrapper items: `sys-co-jb-`, `sys-pr-jb-`, `sys-ob-jb-`, and cards `sys-3NNN-` (a website is a domain numbered from 3000). Leads Scrapper: `-ld-` and `sys-4NNN-`. */
const isJobsId = (id: string): boolean => /^sys-(co|pr|ob)-jb-/.test(id) || /^sys-3\d{3}-/.test(id)
const isLeadsId = (id: string): boolean => /^sys-(co|pr|ob)-ld-/.test(id) || /^sys-4\d{3}-/.test(id)
export const systemUserOf = (item: { id: string }): SystemUser => (isLeadersId(item.id) ? 'world-leaders' : isCompaniesId(item.id) ? 'world-companies' : isJobsId(item.id) ? 'jobs-scrapper' : isLeadsId(item.id) ? 'leads-scrapper' : 'domains-lord')
export const isSystemId = (id: unknown): boolean => typeof id === 'string' && id.startsWith('sys-')
/** The world of an item: the system's items by their own id, the others by the workspace they are in (a workspace by its own id). */
export function worldOf(item: { id: string; companyId?: string | null }): World {
  if (isSystemId(item.id)) return 'system'
  return (item.companyId ?? item.id).startsWith(VOID_PLANS_PREFIX) ? 'void-plans' : 'earth'
}
/** The space of an item: by its workspace (a workspace by its own id), after the world's prefix. */
export function spaceOf(item: { id: string; companyId?: string | null }): Space {
  const key = item.companyId ?? item.id
  return (key.startsWith(VOID_PLANS_PREFIX) ? key.slice(VOID_PLANS_PREFIX.length) : key).startsWith(COMPANIES_MARK) ? 'companies' : 'workspace'
}
/** The items of the chosen world and, outside the system's world, of the chosen space. */
export const inWorld = <T extends { id: string; companyId?: string | null }>(items: readonly T[]): T[] => items.filter((i) => worldOf(i) === current && (current === 'system' ? currentSpace === 'workspace' : spaceOf(i) === currentSpace) && (current !== 'void-plans' || personOf(i) === currentPerson) && (current !== 'system' || systemUserOf(i) === currentUser))
