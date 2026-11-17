import { partitionFor } from './partition'

/** What the session choice needs to know about a card. */
export interface CardSessionInfo {
  id: string
  companyId?: string
  /** 'v2' cards use factory names; cards made before keep their old names so no login is lost. */
  sessionScheme?: 'v1' | 'v2'
}

/**
 * The session partition of one tab of a card.
 * Old cards keep `persist:card-<id>-<tab>`; new cards get a company-scoped name from the factory.
 */
export function cardSessionPartition(card: CardSessionInfo, tabId: string): string {
  if (card.sessionScheme === 'v2' && card.companyId) {
    return partitionFor({ kind: 'card-tab', companyId: card.companyId, cardId: card.id, tabId })
  }
  return `persist:card-${card.id}-${tabId}`
}
