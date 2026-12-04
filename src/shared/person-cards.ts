import type { DashboardProject, ProjectCardType } from './dashboard-contract'
import { isCardTrashed } from './card-trash'
import { ASHUTOSH_ID, personById, personBySlug } from '../voidsplan'
import { profileHomeCardId } from './profile-home'

export interface PersonIdentityRef {
  id: string
  name?: string
  slug?: string
}

const dynamicPersonKey = (personId: string): string =>
  `p${personId.replace(/[^a-z0-9]/gi, '').slice(0, 10).toLowerCase() || 'user'}`

/** The slug/key of a person from their id (`vp-person-thiago`, `thiago`, or dynamic people.json UUID). */
export function resolvePersonSlug(personId: string, people?: readonly PersonIdentityRef[]): string {
  if (!personId || personId === ASHUTOSH_ID || personId === 'ashutosh') return 'ashutosh'
  const byId = personById(personId)
  if (byId) return byId.slug
  const bySlug = personBySlug(personId)
  if (bySlug) return bySlug.slug
  if (personId.startsWith('vp-person-')) return personId.slice('vp-person-'.length)
  const found = people?.find((p) => p.id === personId)
  if (found?.slug) return found.slug
  if (found?.name?.toLowerCase() === 'ashutosh') return 'ashutosh'
  return dynamicPersonKey(personId)
}

/** Resolves the laptop owner's slug from dynamic people.json (or Ashutosh when absent). */
export function resolveOwnerSlug(people?: readonly PersonIdentityRef[]): string {
  if (!people || people.length === 0) return 'ashutosh'
  const owner = people.find((p) => p.id === ASHUTOSH_ID || p.name?.toLowerCase() === 'ashutosh') ?? people[0]!
  return resolvePersonSlug(owner.id, people)
}

/** Is this project card one of the person's? Cards with no Voids Plans owner belong to Ashutosh, the laptop's owner. */
export function belongsToPerson(
  project: Pick<DashboardProject, 'id' | 'companyId' | 'profileId'> & { personId?: string },
  slug: string,
  personId?: string
): boolean {
  if (personId && project.personId) return project.personId === personId
  const prefix = `vp-${slug}-`
  if (project.id.startsWith(prefix)) return true
  if (project.companyId?.startsWith(prefix)) return true
  if (project.profileId?.startsWith(prefix)) return true
  const isOtherVoidPerson = /^vp-(?!person-)[a-z0-9]+-/.test(project.id)
  return !isOtherVoidPerson && slug === 'ashutosh'
}

/** Finds a person's Profile Home (`smart_ai`) card ID from monitors.json projects, falling back to `vp-<slug>-card-profilehome`. */
export function resolveProfileHomeCardId(
  personId: string,
  projects?: readonly DashboardProject[],
  people?: readonly PersonIdentityRef[]
): string {
  const slug = resolvePersonSlug(personId, people)
  const match = projects?.find((p) => p.cardType === 'smart_ai' && belongsToPerson(p, slug, personId))
  return match?.id ?? profileHomeCardId(slug)
}

/** Resolves the owning personId for an L11 Profile Home card using monitors.json and people.json. */
export function resolvePersonIdFromHomeCard(
  cardId: string,
  projects?: readonly DashboardProject[],
  people?: readonly PersonIdentityRef[]
): string | null {
  const proj = projects?.find((p) => p.id === cardId)
  const directPerson = (proj as (DashboardProject & { personId?: string }) | undefined)?.personId
  if (directPerson) return directPerson

  const vpMatch = /^vp-([a-z0-9-]+)-card-profilehome$/.exec(cardId)
  if (vpMatch) {
    const slug = vpMatch[1]!
    const seeded = personBySlug(slug)
    if (seeded) return seeded.id
    const dyn = people?.find((p) => resolvePersonSlug(p.id, people) === slug || dynamicPersonKey(p.id) === slug)
    if (dyn) return dyn.id
    return `vp-person-${slug}`
  }

  if (cardId.startsWith('profile-home-') || proj?.cardType === 'smart_ai') {
    if (people && people.length > 0 && proj) {
      const matched = people.find((p) => {
        const s = resolvePersonSlug(p.id, people)
        return Boolean(proj.companyId?.startsWith(`vp-${s}-`) || proj.profileId?.startsWith(`vp-${s}-`))
      })
      if (matched) return matched.id
    }
  }
  return null
}

function ownsUserProjectCard(p: DashboardProject, slug: string, profileId?: string, personId?: string): boolean {
  const cardType: ProjectCardType = p.cardType ?? 'freelance'
  if (cardType === 'smart_ai' || cardType === 'domain_scraper') return false
  if (profileId) return p.profileId === profileId
  return belongsToPerson(p, slug, personId)
}

/** All non-system, active project cards of the person (or strictly of `profileId` when given). Smart AI and scraper cards are never "projects". */
export function personCards(
  projects: readonly DashboardProject[],
  personId: string,
  profileId?: string,
  people?: readonly PersonIdentityRef[]
): DashboardProject[] {
  const slug = resolvePersonSlug(personId, people)
  return projects.filter((p) => {
    if (p.workflowStatus === 'completed' || isCardTrashed(p)) return false
    return ownsUserProjectCard(p, slug, profileId, personId)
  })
}

/** Trashed project cards of the person (1-week recovery window before automatic permanent delete). */
export function trashedCards(
  projects: readonly DashboardProject[],
  personId: string,
  profileId?: string,
  people?: readonly PersonIdentityRef[]
): DashboardProject[] {
  const slug = resolvePersonSlug(personId, people)
  return projects
    .filter((p) => !p.system && isCardTrashed(p) && ownsUserProjectCard(p, slug, profileId, personId))
    .sort((a, b) => (b.deletedAt ?? b.createdAt).localeCompare(a.deletedAt ?? a.createdAt))
}
