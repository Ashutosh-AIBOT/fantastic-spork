import type { DashboardProject } from "../../shared/dashboard-contract"
import { DOMAIN_SCRAPER_CARDS } from "./domain-scraper-cards.data"

export { DOMAIN_SCRAPER_CARDS } from "./domain-scraper-cards.data"

/** The system's built-in cards (the website scraper cards). Personal and sample cards are not built in: the person adds them. */
export const ALL_HARDCODED_CARDS: readonly DashboardProject[] = [...DOMAIN_SCRAPER_CARDS]

export const TOTAL_HARDCODED_CARD_COUNT = ALL_HARDCODED_CARDS.length
export const TOTAL_HARDCODED_CARDS = TOTAL_HARDCODED_CARD_COUNT

const cardMap = new Map<string, DashboardProject>()
for (const c of ALL_HARDCODED_CARDS) {
  cardMap.set(c.id, c)
}

export function getBackupCardById(id: string): DashboardProject | undefined {
  return cardMap.get(id)
}
