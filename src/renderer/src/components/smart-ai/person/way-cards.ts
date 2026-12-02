import { CARD_TYPES, type CardTypeOption } from '../../../../../shared/card-types'
import type { DashboardProject, ProjectCardType } from '../../../../../shared/dashboard-contract'
import { personCards } from '../../../../../shared/person-cards'

export { personCards }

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
    'research_study',
    'personal_study_goal'
  ]
}

const DEFAULT_ADD_TYPE: Record<string, ProjectCardType> = {
  company: 'auto_job_apply',
  content: 'content_creation',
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

/** Default card type pre-selected when clicking "+ Add Card" from a Way to Earn page. */
export function defaultCardTypeForWay(wayId: string): ProjectCardType {
  return DEFAULT_ADD_TYPE[wayId] ?? 'freelance'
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
