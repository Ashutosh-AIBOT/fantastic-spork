import type { CardLevelId } from './card-levels'

/** Everything a card's activity log records. Typed text is never recorded — only that a field was edited. */
export type ActivityKind =
  | 'click'
  | 'dblclick'
  | 'contextmenu'
  | 'key'
  | 'edit'
  | 'dwell'
  | 'open'
  | 'close'
  | 'agent'
  | 'log'
  | 'error'

/** What was acted on: enough to know which control it was, never the content of a field. */
export interface ActivityTarget { testId?: string; role?: string; label?: string; text?: string; tag?: string }

export interface ActivityPathSegment {
  level: CardLevelId
  id: string
  name?: string
}

export interface ActivitySource {
  layer: 'ui' | 'main' | 'agent' | 'scanner' | 'vault'
  method: string
}

export interface ActivityErrorInfo {
  name: string
  message: string
  code?: string
  stack?: string
}

export interface ActivityEvent {
  /** Epoch ms (system clock). */
  t: number
  /** IANA timezone name, e.g. Asia/Kolkata. */
  tz?: string
  /** Minutes east of UTC (e.g. 330 for IST). */
  tzOffsetMin?: number
  /** Trusted network clock minus system clock in ms; null when offline/unverified. */
  skewMs?: number | null
  kind: ActivityKind
  cardId: string
  /** The card's level, or `app` for things outside any card (top bar, settings…). */
  level: CardLevelId | 'app'
  /** Full hierarchy path from L1 (or Earth) down to this card. */
  path?: ActivityPathSegment[]
  source?: ActivitySource
  outcome?: 'ok' | 'warn' | 'error'
  durationMs?: number
  error?: ActivityErrorInfo
  target?: ActivityTarget
  /** Cursor position for clicks and cursor stops (CSS pixels, rounded). */
  x?: number
  y?: number
  /** Shortcut pressed, e.g. `Ctrl+K`, `Escape`. */
  key?: string
  /** Short free text: the card label on open, the agent question, the log message… (masked on storage). */
  detail?: string
}

export interface CardActivitySummary { cardId: string; days: string[]; lastAt: number | null; events: number }

export interface ActivityQuery { cardId: string; day?: string; kinds?: ActivityKind[]; limit?: number }

export interface CombinedActivityQuery {
  cardIds?: string[]
  levels?: Array<CardLevelId | 'app'>
  from?: string
  to?: string
  kinds?: ActivityKind[]
  limit?: number
  /**
   * P12 isolation: the reading card's path (root first). Only events of that card and its descendants are returned;
   * events without a path can never be placed in a scope and are left out.
   */
  scope?: Array<Pick<ActivityPathSegment, 'level' | 'id'>>
}
