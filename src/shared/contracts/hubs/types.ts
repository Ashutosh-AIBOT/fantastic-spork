import type { GrantLevel, Hub, HubTask } from '../../../hubs'
import type { PowerState } from '../../powers'

export type HubsResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** A card as a hub page shows it. */
export interface HubMemberView {
  cardId: string
  cardName: string
  profileId: string
  profileName: string
  /** Powers switched on for the card, as small pills. */
  powers: Array<{ id: string; name: string; state: PowerState }>
  /** What the card owner allows this hub to do; null = nothing (the default). */
  grant: GrantLevel | null
  /** False when the card no longer exists. */
  present: boolean
}

export interface HubView {
  hub: Hub
  members: HubMemberView[]
  tasks: HubTask[]
}

/** A card of the company that could join a hub. */
export interface HubCandidate {
  cardId: string
  cardName: string
  profileId: string
  profileName: string
  /** Already a member of the hub being edited. */
  member: boolean
}

export interface HubCreateRequest { companyId: string; name: string; cardIds: string[] }
export interface HubMemberRequest { hubId: string; cardId: string }
export interface HubGrantRequest { hubId: string; cardId: string; level: GrantLevel | null }
