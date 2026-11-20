import { buildCardProject } from '../../shared/create-card'
import type { DashboardProject } from '../../shared/dashboard-contract'
import type { Profile } from '../../shared/types'
import type { SystemData } from './system-tree'

const pad = (n: number, w: number): string => String(n).padStart(w, '0')
export const systemCompanyId = (group: number): string => `sys-co-${pad(group, 2)}`
/** A profile for each domain (named after it), inside its group's workspace; its cards are the sections of that domain. */
export const systemProfileId = (group: number, domain: number): string => `sys-pr-${pad(group, 2)}-${pad(domain, 3)}`

export interface SystemStores {
  companyStore: { ensureSystem: (items: Array<{ id: string; name: string }>) => Promise<void> }
  profileStore: { ensureSystem: (items: Array<{ id: string; name: string; companyId: string; observer?: boolean }>) => Promise<void> }
  monitorStore: { ensureSystemProjects: (items: DashboardProject[]) => Promise<void> }
}

/** The real stored form of Domains-Lord: a workspace and a profile for each group, and a Domain Scrapper card for each section of each domain. Safe to run at every start; it only creates or renames what the system owns. */
export async function seedSystem(data: SystemData, stores: SystemStores, now: () => string = () => new Date().toISOString()): Promise<{ companies: number; cards: number }> {
  const at = now()
  await stores.companyStore.ensureSystem(data.tree.workspaces.map((w) => ({ id: systemCompanyId(w.group), name: w.name })))
  const profiles = data.tree.workspaces.flatMap((w) => [
    { id: `sys-ob-${pad(w.group, 2)}`, name: 'Observer', companyId: systemCompanyId(w.group), observer: true },
    ...[...new Map(w.cards.map((c) => [c.domain, c.domainName])).entries()].map(([n, name]) => ({ id: systemProfileId(w.group, n), name, companyId: systemCompanyId(w.group) }))
  ])
  await stores.profileStore.ensureSystem(profiles)
  const projects: DashboardProject[] = []
  for (const w of data.tree.workspaces) {
    for (const c of w.cards) {
      const base = buildCardProject({ name: c.name, profile: { id: systemProfileId(w.group, c.domain), apps: {} } as unknown as Profile, now: () => Date.parse(at), random: () => 0 })
      projects.push({
        ...base, id: c.id, system: true, companyId: systemCompanyId(w.group), profileId: systemProfileId(w.group, c.domain), cardType: 'domain_scraper', sessionScheme: 'v2', clientName: c.domainName, teamId: `system-${c.id}`, teamName: c.name,
        powers: { [`domain-${pad(c.domain, 3)}`]: { enabled: true, addedAt: at, status: 'added' } }, createdAt: at
      })
    }
  }
  await stores.monitorStore.ensureSystemProjects(projects)
  return { companies: data.tree.workspaces.length, cards: projects.length }
}
