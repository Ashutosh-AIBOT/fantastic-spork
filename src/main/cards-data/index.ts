import type { DashboardProject } from "../../shared/dashboard-contract"
import { readSeed } from "../storage/seed-data"

/** The system's built-in cards (the website scraper cards). Personal and sample cards are not built in: the person adds them. */
export const TOTAL_HARDCODED_CARD_COUNT = 7172
export const TOTAL_HARDCODED_CARDS = TOTAL_HARDCODED_CARD_COUNT

/** Reads the built-in cards from resources/seed/cards.json. Call it only when they are needed: it is not cached. */
export function loadHardcodedCards(): DashboardProject[] {
  return readSeed<DashboardProject>("cards")
}

export function getBackupCardById(id: string): DashboardProject | undefined {
  return loadHardcodedCards().find((c) => c.id === id)
}
