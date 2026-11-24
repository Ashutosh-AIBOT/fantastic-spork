import type { DashboardProject } from "../../shared/dashboard-contract"
import { FREELANCE_CARDS } from "./freelance-cards.data"
import { CONTENT_CREATION_CARDS } from "./content-creation-cards.data"
import { SMART_AI_CARDS } from "./smart-ai-cards.data"
import { DOMAIN_SCRAPER_CARDS } from "./domain-scraper-cards.data"

export { FREELANCE_CARDS } from "./freelance-cards.data"
export { CONTENT_CREATION_CARDS } from "./content-creation-cards.data"
export { SMART_AI_CARDS } from "./smart-ai-cards.data"
export { DOMAIN_SCRAPER_CARDS } from "./domain-scraper-cards.data"

export const ALL_HARDCODED_CARDS: readonly DashboardProject[] = [
  ...FREELANCE_CARDS,
  ...CONTENT_CREATION_CARDS,
  ...SMART_AI_CARDS,
  ...DOMAIN_SCRAPER_CARDS
]

export const TOTAL_HARDCODED_CARD_COUNT = ALL_HARDCODED_CARDS.length
export const TOTAL_HARDCODED_CARDS = TOTAL_HARDCODED_CARD_COUNT

const cardMap = new Map<string, DashboardProject>()
for (const c of ALL_HARDCODED_CARDS) {
  cardMap.set(c.id, c)
}

export function getBackupCardById(id: string): DashboardProject | undefined {
  return cardMap.get(id)
}
