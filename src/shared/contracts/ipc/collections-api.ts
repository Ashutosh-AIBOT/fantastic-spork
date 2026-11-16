import type {
  CollectionsResult, PowerSetRequest, PowersView, TabKeyRow, TabKeySetRequest, TraceEvent, TraceReadRequest
} from '../collections'

/** window.api.collections: powers of a card, the 15-minute trace, and tab keys. */
export interface CollectionsApi {
  powersList: (projectId: string) => Promise<CollectionsResult<PowersView>>
  powersSet: (req: PowerSetRequest) => Promise<CollectionsResult<PowersView>>
  traceRead: (req: TraceReadRequest) => Promise<CollectionsResult<TraceEvent[]>>
  tabKeysList: (projectId: string) => Promise<CollectionsResult<TabKeyRow[]>>
  tabKeySet: (req: TabKeySetRequest) => Promise<CollectionsResult<TabKeyRow[]>>
}
