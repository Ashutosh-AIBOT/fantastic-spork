import { readFileSync } from 'node:fs'
import { cardSessionPartition, type CardSessionInfo } from '../../shared/isolation'

const cards = new Map<string, CardSessionInfo>()

/** Remember how a card names its sessions (from its saved project). */
export function registerCardSession(card: { id: string; companyId?: string; sessionScheme?: 'v1' | 'v2' }): void {
  cards.set(card.id, { id: card.id, companyId: card.companyId, sessionScheme: card.sessionScheme })
}

/** Read monitors.json once at startup, before any view is created, so every card gets its right name from the first call. */
export function loadCardSessionRegistrySync(monitorsFile: string): number {
  try {
    const data = JSON.parse(readFileSync(monitorsFile, 'utf8')) as { projects?: Array<{ id: string; companyId?: string; sessionScheme?: 'v1' | 'v2' }> }
    for (const p of data.projects ?? []) if (p && typeof p.id === 'string') registerCardSession(p)
  } catch {
    // no file yet: a fresh install has no cards
  }
  return cards.size
}

/** The session partition of one tab of a card. Old cards keep their old names; new cards get company-scoped ones. */
export function partitionOfCardTab(cardId: string, tabId: string): string {
  return cardSessionPartition(cards.get(cardId) ?? { id: cardId }, tabId)
}

export const clearCardSessionRegistry = (): void => cards.clear()
