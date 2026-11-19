import type {
  CollectionsResult, PowerSetRequest, PowersView, TabKeyRow, TabKeySetRequest, TraceEvent, TraceReadRequest
} from '../collections'

/** One line of the Google session check: what was checked, whether it passed, and the plain detail (counts only, never cookie values or accounts). */
export interface SessionCheck { name: string; ok: boolean; detail: string }

/** window.api.collections: powers of a card, the 15-minute trace, and tab keys. */
export interface CollectionsApi {
  powersList: (projectId: string) => Promise<CollectionsResult<PowersView>>
  powersSet: (req: PowerSetRequest) => Promise<CollectionsResult<PowersView>>
  traceRead: (req: TraceReadRequest) => Promise<CollectionsResult<TraceEvent[]>>
  tabKeysList: (projectId: string) => Promise<CollectionsResult<TabKeyRow[]>>
  tabKeySet: (req: TabKeySetRequest) => Promise<CollectionsResult<TabKeyRow[]>>
  /** Check that every card holds its profile's Google login and that open tabs use the card's session. */
  auditSessions: () => Promise<CollectionsResult<SessionCheck[]>>
}
