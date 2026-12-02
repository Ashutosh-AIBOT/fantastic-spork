import type { DashboardProject, ProjectCardType } from './dashboard-contract'
import { isCardTrashed } from './card-trash'
import { personById, personBySlug } from '../voidsplan'

/** The slug of a person from any of their ids (`vp-person-thiago`, `thiago`, a Voids Plans person id); Ashutosh when unknown. */
export function resolvePersonSlug(personId: string): string {
  const byId = personById(personId)
  if (byId) return byId.slug
  const bySlug = personBySlug(personId)
  if (bySlug) return bySlug.slug
  if (personId.startsWith('vp-person-')) return personId.slice('vp-person-'.length)
  return 'ashutosh'
}

/** Is this project card one of the person's? Cards with no Voids Plans owner belong to Ashutosh, the laptop's owner. */
export function belongsToPerson(project: Pick<DashboardProject, 'id' | 'companyId' | 'profileId'>, slug: string): boolean {
  const prefix = `vp-${slug}-`
  if (project.id.startsWith(prefix)) return true
  if (project.companyId?.startsWith(prefix)) return true
  if (project.profileId?.startsWith(prefix)) return true
  const isOtherVoidPerson = /^vp-(?!person-)[a-z]+-/.test(project.id)
  return !isOtherVoidPerson && slug === 'ashutosh'
}

function ownsUserProjectCard(p: DashboardProject, slug: string, profileId?: string): boolean {
  const cardType: ProjectCardType = p.cardType ?? 'freelance'
  if (cardType === 'smart_ai' || cardType === 'domain_scraper') return false
  if (profileId) return p.profileId === profileId
  return belongsToPerson(p, slug)
}

/** All non-system, active project cards of the person (or strictly of `profileId` when given). Smart AI and scraper cards are never "projects". */
export function personCards(projects: readonly DashboardProject[], personId: string, profileId?: string): DashboardProject[] {
  const slug = resolvePersonSlug(personId)
  return projects.filter((p) => {
    if (p.workflowStatus === 'completed' || isCardTrashed(p)) return false
    return ownsUserProjectCard(p, slug, profileId)
  })
}

/** Trashed project cards of the person (1-week recovery window before automatic permanent delete). */
export function trashedCards(projects: readonly DashboardProject[], personId: string, profileId?: string): DashboardProject[] {
  const slug = resolvePersonSlug(personId)
  return projects
    .filter((p) => !p.system && isCardTrashed(p) && ownsUserProjectCard(p, slug, profileId))
    .sort((a, b) => (b.deletedAt ?? b.createdAt).localeCompare(a.deletedAt ?? a.createdAt))
}
