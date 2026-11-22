import { buildCardProject } from '../../shared/create-card'
import type { DashboardProject } from '../../shared/dashboard-contract'
import type { Profile } from '../../shared/types'
import type { SystemData } from './system-tree'

const pad = (n: number, w: number): string => String(n).padStart(w, '0')
export const systemCompanyId = (group: number): string => `sys-co-${pad(group, 2)}`
/** A profile for each domain (named after it), inside its group's workspace; its cards are the sections of that domain. */
export const systemProfileId = (group: number, domain: number): string => `sys-pr-${pad(group, 2)}-${pad(domain, 3)}`

/** How the ids of a user's workspaces, profiles and observers are made (Domains-Lord and World Leaders do not share any). */
export interface SeedIds { company: (group: number) => string; profile: (group: number, domain: number) => string; observer: (group: number) => string }
export const DOMAINS_LORD_IDS: SeedIds = { company: systemCompanyId, profile: systemProfileId, observer: (g) => `sys-ob-${pad(g, 2)}` }
export const LEADERS_IDS: SeedIds = { company: (g) => `sys-co-wl-${pad(g, 2)}`, profile: (_g, d) => `sys-pr-wl-${pad(d, 4)}`, observer: (g) => `sys-ob-wl-${pad(g, 2)}` }

/** The ids of any board user, made from its prefix (`tr`, `es`, `mk`, `cn`, ...). */
export const boardIds = (prefix: string): SeedIds => ({ company: (g) => `sys-co-${prefix}-${pad(g, 2)}`, profile: (_g, d) => `sys-pr-${prefix}-${pad(d, 4)}`, observer: (g) => `sys-ob-${prefix}-${pad(g, 2)}` })
export const JOBS_IDS: SeedIds = { company: (g) => `sys-co-jb-${pad(g, 2)}`, profile: (_g, d) => `sys-pr-jb-${pad(d, 4)}`, observer: (g) => `sys-ob-jb-${pad(g, 2)}` }
export const LEADS_IDS: SeedIds = { company: (g) => `sys-co-ld-${pad(g, 2)}`, profile: (_g, d) => `sys-pr-ld-${pad(d, 4)}`, observer: (g) => `sys-ob-ld-${pad(g, 2)}` }
export const COMPANIES_IDS: SeedIds = { company: (g) => `sys-co-wc-${pad(g, 2)}`, profile: (_g, d) => `sys-pr-wc-${pad(d, 4)}`, observer: (g) => `sys-ob-wc-${pad(g, 2)}` }

export interface SystemStores {
  companyStore: { ensureSystem: (items: Array<{ id: string; name: string }>) => Promise<void> }
  profileStore: { ensureSystem: (items: Array<{ id: string; name: string; companyId: string; observer?: boolean }>) => Promise<void> }
  monitorStore: { ensureSystemProjects: (items: DashboardProject[]) => Promise<void> }
}

type Own = { companies: Array<{ id: string; name: string }>; profiles: Array<{ id: string; name: string; companyId: string; observer?: boolean }>; projects: DashboardProject[] }

/** What one system user owns, as stored: a workspace for each group, a profile for each domain (and an Observer), and a Domain Scrapper card for each section. */
function itemsOf(data: SystemData, ids: SeedIds, at: string): Own {
  const companies = data.tree.workspaces.map((w) => ({ id: ids.company(w.group), name: w.name }))
  const profiles = data.tree.workspaces.flatMap((w) => [
    { id: ids.observer(w.group), name: 'Observer', companyId: ids.company(w.group), observer: true },
    ...[...new Map(w.cards.map((c) => [c.domain, c.domainName])).entries()].map(([n, name]) => ({ id: ids.profile(w.group, n), name, companyId: ids.company(w.group) }))
  ])
  const projects: DashboardProject[] = []
  for (const w of data.tree.workspaces) {
    for (const c of w.cards) {
      const base = buildCardProject({ name: c.name, profile: { id: ids.profile(w.group, c.domain), apps: {} } as unknown as Profile, now: () => Date.parse(at), random: () => 0 })
      projects.push({
        ...base, id: c.id, system: true, companyId: ids.company(w.group), profileId: ids.profile(w.group, c.domain), cardType: 'domain_scraper', sessionScheme: 'v2', clientName: c.domainName, teamId: `system-${c.id}`, teamName: c.name,
        powers: { [`domain-${pad(c.domain, 3)}`]: { enabled: true, addedAt: at, status: 'added' } }, createdAt: at
      })
    }
  }
  return { companies, profiles, projects }
}

/**
 * The real stored form of the system users: for each, a workspace for each group, a profile for each domain and a Domain Scrapper card for each section. Safe to run at every start; it only creates or renames what the system owns.
 * All users go in ONE call to each store: a store keeps exactly what it was last given as the system's items, so seeding them one by one would remove the others'.
 */
export async function seedSystemUsers(users: ReadonlyArray<{ data: SystemData; ids: SeedIds }>, stores: SystemStores, now: () => string = () => new Date().toISOString()): Promise<{ companies: number; cards: number }> {
  const at = now(); const all = users.map((u) => itemsOf(u.data, u.ids, at))
  await stores.companyStore.ensureSystem(all.flatMap((o) => o.companies))
  await stores.profileStore.ensureSystem(all.flatMap((o) => o.profiles))
  await stores.monitorStore.ensureSystemProjects(all.flatMap((o) => o.projects))
  return { companies: all.reduce((n, o) => n + o.companies.length, 0), cards: all.reduce((n, o) => n + o.projects.length, 0) }
}

/** One user alone (Domains-Lord by default). */
export const seedSystem = (data: SystemData, stores: SystemStores, now?: () => string, ids: SeedIds = DOMAINS_LORD_IDS): Promise<{ companies: number; cards: number }> => seedSystemUsers([{ data, ids }], stores, now)
