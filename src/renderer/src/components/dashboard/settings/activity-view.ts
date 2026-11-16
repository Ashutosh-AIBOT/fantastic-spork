import type { TraceEvent, TraceOutcome } from '../../../../../shared/trace'

export const OUTCOMES: TraceOutcome[] = ['ok', 'denied', 'error', 'cancelled', 'timeout']

export const OUTCOME_LABEL: Record<TraceOutcome, string> = {
  ok: 'OK', denied: 'Denied', error: 'Error', cancelled: 'Cancelled', timeout: 'Timed out'
}

export const OUTCOME_TONE: Record<TraceOutcome, 'ok' | 'wait' | 'warn' | 'bad'> = {
  ok: 'ok', denied: 'warn', error: 'bad', cancelled: 'wait', timeout: 'warn'
}

export interface ActivityFilter {
  outcome: TraceOutcome | 'all'
  suite: string | 'all'
}

/** Newest first, filtered. The input is never changed. */
export function visibleEvents(events: readonly TraceEvent[], f: ActivityFilter): TraceEvent[] {
  return events
    .filter((e) => (f.outcome === 'all' || e.outcome === f.outcome) && (f.suite === 'all' || (e.suiteId ?? e.controller ?? 'app') === f.suite))
    .sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts))
}

export function outcomeCounts(events: readonly TraceEvent[]): Record<TraceOutcome, number> {
  const out: Record<TraceOutcome, number> = { ok: 0, denied: 0, error: 0, cancelled: 0, timeout: 0 }
  for (const e of events) out[e.outcome] += 1
  return out
}

/** The sites and controllers that appear in the events, sorted, for the filter. */
export function suitesIn(events: readonly TraceEvent[]): string[] {
  return [...new Set(events.map((e) => e.suiteId ?? e.controller ?? 'app'))].sort()
}

export const clock = (iso: string): string => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export const duration = (ms: number): string => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`)
