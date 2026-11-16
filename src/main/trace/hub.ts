import { TraceBuffer, withTrace, type TraceEvent, type TraceOptions, type TraceScope } from '../../shared/trace'
import type { Disposables } from '../lifecycle/disposables'

export type TraceLogFn = (level: 'debug' | 'info' | 'warn' | 'error', message: string, meta: unknown, category: 'a2a' | 'dispatch') => void

export interface TraceHubDeps {
  log: TraceLogFn
  now?: () => number
  newId?: () => string
}

const LEVEL = { ok: 'debug', cancelled: 'info', denied: 'warn', timeout: 'warn', error: 'error' } as const

/** One place that records every traced call: into the 15-minute buffer (card, hub, global) and the app log. */
export function createTraceHub(deps: TraceHubDeps) {
  const buffer = new TraceBuffer({ now: deps.now })
  const sink = (e: TraceEvent): void => {
    buffer.add(e)
    const where = [e.companyId, e.cardId && `card:${e.cardId}`, e.suiteId && `suite:${e.suiteId}`].filter(Boolean).join(' ')
    deps.log(LEVEL[e.outcome], `${e.event} ${e.outcome}${e.reason ? `: ${e.reason}` : ''} (${where || 'app'}, ${e.durationMs} ms)`, e,
      e.event.startsWith('a2a.') ? 'a2a' : 'dispatch')
  }
  return {
    buffer,
    sink,
    run: <T>(options: TraceOptions, fn: (signal: AbortSignal) => Promise<T>): Promise<T> =>
      withTrace(options, fn, { sink, now: deps.now, newId: deps.newId }),
    read: (companyId: string | undefined, scope: TraceScope) => buffer.read(companyId, scope),
    /** Expire old events every minute even when nobody is reading. */
    start: (d: Disposables): void => { d.interval(() => buffer.prune(), 60_000) }
  }
}

export type TraceHub = ReturnType<typeof createTraceHub>
