import type { CardLevelId } from './card-levels'

/** Everything a card's activity log records. Typed text is never recorded — only that a field was edited. */
export type ActivityKind = 'click' | 'dblclick' | 'contextmenu' | 'key' | 'edit' | 'dwell' | 'open' | 'close' | 'agent' | 'log'

/** What was acted on: enough to know which control it was, never the content of a field. */
export interface ActivityTarget { testId?: string; role?: string; label?: string; text?: string; tag?: string }

export interface ActivityEvent {
  /** Epoch ms. */
  t: number
  kind: ActivityKind
  cardId: string
  /** The card's level, or `app` for things outside any card (top bar, settings…). */
  level: CardLevelId | 'app'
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
}
