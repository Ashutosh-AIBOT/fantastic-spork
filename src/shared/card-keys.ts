import type { CardLevelId } from './card-levels'

export type KeyAgent = 'xomni' | 'openclaw' | 'hermes' | 'claude' | 'any'

/** A card's right to use a key; with `includeChildren` every card inside it may use it too. */
export interface KeyGrant {
  cardId: string
  cardPath: Array<{ level: CardLevelId; id: string; name?: string }>
  includeChildren: boolean
  agents: KeyAgent[]
}

/** What the page sees of a key: never its value — only the last 4 characters as a fingerprint. */
export interface KeyView {
  id: string
  label: string
  service: string
  fingerprint: string
  addedAt: string
  lastUsedAt: string | null
  lastUsedBy: string | null
  grants: KeyGrant[]
  approvedAgents: string[]
  revealTo: string[]
  /** Set when this card gets the key from a card above it ("inherited from Earth"). */
  inheritedFrom: string | null
}
