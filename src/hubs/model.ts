export type GrantLevel = 'read' | 'ask' | 'act'
export const GRANT_LEVELS: readonly GrantLevel[] = ['read', 'ask', 'act']

export interface Hub {
  id: string
  companyId: string
  name: string
  createdBy: string
  memberCardIds: string[]
  createdAt: string
}

export interface HubGrant {
  hubId: string
  cardId: string
  level: GrantLevel
  grantedBy: string
  grantedAt: string
  revokedAt?: string
}

export type HubTaskStatus = 'queued' | 'running' | 'done' | 'denied' | 'cancelled' | 'timeout' | 'error'

export interface HubTask {
  id: string
  hubId: string
  corr: string
  assignedCardId: string
  text: string
  status: HubTaskStatus
  result?: string
  reason?: string
  createdAt: string
  finishedAt?: string
}

/** A card as the hub sees it: which company it belongs to and who owns it. */
export interface HubCardRef {
  id: string
  companyId: string
  profileId: string
}

export class CompanyWallError extends Error {
  constructor(message = 'A hub can only hold cards of its own working space.') {
    super(message)
    this.name = 'CompanyWallError'
  }
}
