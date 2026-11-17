import { CompanyWallError, type Hub, type HubCardRef, type HubGrant, type HubTask } from './model'

export const MAX_MEMBERS_WARNING = 20

export function createHub(input: { id: string; companyId: string; name: string; createdBy: string; cards: readonly HubCardRef[]; now?: () => string }): Hub {
  const name = input.name.trim()
  if (!name) throw new Error('A hub needs a name.')
  const cards = input.cards
  if (cards.some((c) => c.companyId !== input.companyId)) throw new CompanyWallError()
  return {
    id: input.id,
    companyId: input.companyId,
    name,
    createdBy: input.createdBy,
    memberCardIds: [...new Set(cards.map((c) => c.id))],
    createdAt: (input.now ?? (() => new Date().toISOString()))()
  }
}

export function addMember(hub: Hub, card: HubCardRef): Hub {
  if (card.companyId !== hub.companyId) throw new CompanyWallError()
  return hub.memberCardIds.includes(card.id) ? hub : { ...hub, memberCardIds: [...hub.memberCardIds, card.id] }
}

export interface RemovalResult {
  hub: Hub
  grants: HubGrant[]
  tasks: HubTask[]
}

/** Removing a member drops its grants and ends its pending tasks with a reason. */
export function removeMember(hub: Hub, cardId: string, grants: readonly HubGrant[], tasks: readonly HubTask[], now = new Date().toISOString()): RemovalResult {
  return {
    hub: { ...hub, memberCardIds: hub.memberCardIds.filter((id) => id !== cardId) },
    grants: grants.filter((g) => !(g.hubId === hub.id && g.cardId === cardId)),
    tasks: tasks.map((t) =>
      t.hubId === hub.id && t.assignedCardId === cardId && (t.status === 'queued' || t.status === 'running')
        ? { ...t, status: 'error', reason: 'member removed', finishedAt: now }
        : t
    )
  }
}
