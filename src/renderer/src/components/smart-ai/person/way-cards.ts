import { CARD_TYPES, type CardTypeOption } from '../../../../../shared/card-types'
import type { DashboardProject, ProjectCardType } from '../../../../../shared/dashboard-contract'
import { personById, personBySlug } from '../../../../../voidsplan'

const WAY_CARD_TYPES: Record<string, readonly ProjectCardType[]> = {
  company: ['auto_job_apply'],
  content: ['content_creation', 'youtube_channel', 'podcast', 'blog_writing', 'newsletter'],
  social: ['social_media'],
  trader: ['auto_trading', 'crypto_trading'],
  freelancer: ['freelance', 'web_agency', 'virtual_assistant', 'seo_agency', 'lead_generation'],
  business: ['business', 'company_creation', 'ecommerce_store', 'dropshipping', 'print_on_demand', 'saas_startup'],
  more: [
    'affiliate_marketing',
    'online_courses',
    'tutoring_coaching',
    'bug_bounty',
    'domain_flipping',
    'website_scraping',
    'knowledge_scraper',
    'exam_prep',
    'language_learning',
    'coding_skills',
    'research_study'
  ]
}

const DEFAULT_ADD_TYPE: Record<string, ProjectCardType> = {
  company: 'auto_job_apply',
  content: 'freelance',
  social: 'freelance',
  trader: 'freelance',
  freelancer: 'freelance',
  business: 'freelance',
  more: 'freelance'
}

export interface WayCardsResult {
  matchingCards: DashboardProject[]
  relatedTypes: CardTypeOption[]
}

function resolvePersonSlug(personId: string): string {
  const byId = personById(personId)
  if (byId) return byId.slug
  const bySlug = personBySlug(personId)
  if (bySlug) return bySlug.slug
  if (personId.startsWith('vp-person-')) return personId.slice('vp-person-'.length)
  return 'ashutosh'
}

function belongsToPerson(project: DashboardProject, slug: string): boolean {
  const prefix = `vp-${slug}-`
  if (project.id.startsWith(prefix)) return true
  if (project.companyId?.startsWith(prefix)) return true
  if (project.profileId?.startsWith(prefix)) return true
  const isOtherVoidPerson = /^vp-(?!person-)[a-z]+-/.test(project.id)
  if (!isOtherVoidPerson && slug === 'ashutosh') return true
  return false
}

/** Default card type pre-selected when clicking "+ Add Card" from a Way to Earn page. */
export function defaultCardTypeForWay(wayId: string): ProjectCardType {
  return DEFAULT_ADD_TYPE[wayId] ?? 'freelance'
}

/** Returns all non-system, active project cards belonging to the given person (or strictly to `profileId` when provided). */
export function personCards(projects: readonly DashboardProject[], personId: string, profileId?: string): DashboardProject[] {
  const slug = resolvePersonSlug(personId)
  return projects.filter((p) => {
    if (p.workflowStatus === 'completed' || p.workflowStatus === 'removed') return false
    const cardType: ProjectCardType = p.cardType ?? 'freelance'
    if (cardType === 'smart_ai' || cardType === 'domain_scraper') return false
    if (profileId) return p.profileId === profileId
    return belongsToPerson(p, slug)
  })
}

/** Returns only the project cards belonging to the person and matching the given Way to Earn. */
export function cardsForWay(
  projects: readonly DashboardProject[],
  personId: string,
  wayId: string,
  profileId?: string
): WayCardsResult {
  const allowedTypes = WAY_CARD_TYPES[wayId] ?? []
  const allowedSet = new Set<ProjectCardType>(allowedTypes)
  const matchingCards = personCards(projects, personId, profileId).filter((p) => allowedSet.has(p.cardType ?? 'freelance'))
  const relatedTypes = CARD_TYPES.filter((t) => !t.system && allowedSet.has(t.id))
  return { matchingCards, relatedTypes }
}

/** Returns all active cards of one exact CardType belonging to the given person (or `profileId`). */
export function cardsOfType(
  projects: readonly DashboardProject[],
  personId: string,
  cardTypeId: ProjectCardType,
  profileId?: string
): DashboardProject[] {
  return personCards(projects, personId, profileId).filter((p) => (p.cardType ?? 'freelance') === cardTypeId)
}

/** Counts active cards per CardType for the given person (or `profileId`). */
export function cardCountsByType(
  projects: readonly DashboardProject[],
  personId: string,
  profileId?: string
): Map<ProjectCardType, number> {
  const counts = new Map<ProjectCardType, number>()
  for (const p of personCards(projects, personId, profileId)) {
    const t: ProjectCardType = p.cardType ?? 'freelance'
    counts.set(t, (counts.get(t) ?? 0) + 1)
  }
  return counts
}
