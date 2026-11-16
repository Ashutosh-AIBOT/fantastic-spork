/** One line of the strict trace: who did what, where, and how it ended. */
export type TraceOutcome = 'ok' | 'denied' | 'error' | 'cancelled' | 'timeout'

export interface TraceContext {
  companyId?: string
  profileId?: string
  cardId?: string
  tabId?: string
  suiteId?: string
  /** Which controller acted, e.g. `slack` or `whatsapp`. */
  controller?: string
  hubId?: string
  /** Correlation id shared by every hop of one request. */
  corr?: string
}

export interface TraceEvent extends TraceContext {
  id: string
  /** ISO time the call ended. */
  ts: string
  event: string
  outcome: TraceOutcome
  reason?: string
  durationMs: number
  meta?: Record<string, unknown>
}

/** Where an event is kept: its card, its hub, and always the company-wide global view. */
export type TraceScope = 'global' | `card:${string}` | `hub:${string}`

/** The strict trace keeps the last 15 minutes. */
export const TRACE_TTL_MS = 15 * 60 * 1000
