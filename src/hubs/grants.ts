import { GRANT_LEVELS, type GrantLevel, type HubGrant } from './model'

const rank = (l: GrantLevel): number => GRANT_LEVELS.indexOf(l)

/** The active grant of a card in a hub, or null. Nothing is shared by default. */
export function activeGrant(grants: readonly HubGrant[], hubId: string, cardId: string): HubGrant | null {
  const live = grants.filter((g) => g.hubId === hubId && g.cardId === cardId && !g.revokedAt)
  return live.sort((a, b) => b.grantedAt.localeCompare(a.grantedAt))[0] ?? null
}

/** A higher level includes the lower ones: act implies ask implies read. */
export function canDo(grants: readonly HubGrant[], hubId: string, cardId: string, needed: GrantLevel): boolean {
  const g = activeGrant(grants, hubId, cardId)
  return g !== null && rank(g.level) >= rank(needed)
}

export function grant(grants: readonly HubGrant[], g: Omit<HubGrant, 'grantedAt' | 'revokedAt'>, now = new Date().toISOString()): HubGrant[] {
  const revoked = revoke(grants, g.hubId, g.cardId, now)
  return [...revoked, { ...g, grantedAt: now }]
}

export function revoke(grants: readonly HubGrant[], hubId: string, cardId: string, now = new Date().toISOString()): HubGrant[] {
  return grants.map((g) => (g.hubId === hubId && g.cardId === cardId && !g.revokedAt ? { ...g, revokedAt: now } : g))
}

/** Why a hub request to a card is refused, or null when allowed. */
export function denyReason(grants: readonly HubGrant[], hubId: string, cardId: string, needed: GrantLevel): string | null {
  return canDo(grants, hubId, cardId, needed) ? null : `Not granted: the card owner has not allowed "${needed}" for this hub.`
}
