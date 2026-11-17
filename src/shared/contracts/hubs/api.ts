import type { Hub } from '../../../hubs'
import type { TraceEvent } from '../../trace'
import type { HubCandidate, HubCreateRequest, HubGrantRequest, HubMemberRequest, HubsResult, HubView } from './types'

/** window.api.hubs: collection hubs of a company. All rules are enforced in main. */
export interface HubsApi {
  list: (companyId: string) => Promise<HubsResult<Hub[]>>
  candidates: (companyId: string, hubId?: string) => Promise<HubsResult<HubCandidate[]>>
  view: (hubId: string) => Promise<HubsResult<HubView>>
  create: (req: HubCreateRequest) => Promise<HubsResult<Hub>>
  addMember: (req: HubMemberRequest) => Promise<HubsResult<HubView>>
  removeMember: (req: HubMemberRequest) => Promise<HubsResult<HubView>>
  setGrant: (req: HubGrantRequest) => Promise<HubsResult<HubView>>
  delete: (hubId: string) => Promise<HubsResult<true>>
  /** The last 15 minutes of this hub's trace. */
  activity: (hubId: string) => Promise<HubsResult<TraceEvent[]>>
}
