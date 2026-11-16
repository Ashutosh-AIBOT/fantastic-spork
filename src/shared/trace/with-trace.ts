import { redact } from './redact'
import type { TraceContext, TraceEvent, TraceOutcome } from './types'

/** Throw this from inside a traced call when a rule refused it (logged as `denied`, then rethrown). */
export class TraceDenied extends Error {
  constructor(message: string) { super(message); this.name = 'TraceDenied' }
}
export class TraceTimeout extends Error {
  constructor(public readonly ms: number) { super(`Timed out after ${ms} ms`); this.name = 'TraceTimeout' }
}

export interface TraceDeps {
  sink: (event: TraceEvent) => void
  now?: () => number
  newId?: () => string
}

export interface TraceOptions extends TraceContext {
  event: string
  meta?: Record<string, unknown>
  /** Outside cancel (window closed, user pressed stop). */
  signal?: AbortSignal
  timeoutMs?: number
  /** For calls that report failure in their result instead of throwing: say how that result should be logged. */
  classify?: (result: unknown) => { outcome: TraceOutcome; reason?: string }
}

const isAbort = (e: unknown): boolean => e instanceof Error && (e.name === 'AbortError' || e.name === 'TraceCancelled')

/**
 * Run `fn` and write exactly ONE terminal event: ok, denied, error, cancelled or timeout.
 * Logging can never break the call: sink errors are swallowed. The original error is always rethrown.
 */
export async function withTrace<T>(
  options: TraceOptions,
  fn: (signal: AbortSignal) => Promise<T>,
  deps: TraceDeps
): Promise<T> {
  const now = deps.now ?? Date.now
  const started = now()
  const inner = new AbortController()
  const { event, meta, signal, timeoutMs, classify, ...ctx } = options
  const corr = ctx.corr ?? (deps.newId ?? (() => `t_${started}_${Math.random().toString(36).slice(2, 8)}`))()
  let timer: ReturnType<typeof setTimeout> | undefined
  let timedOut = false
  const onOuterAbort = (): void => inner.abort()
  signal?.addEventListener('abort', onOuterAbort, { once: true })
  const emit = (outcome: TraceOutcome, reason?: string): void => {
    const e: TraceEvent = {
      ...ctx, corr, id: `${corr}:${event}`, ts: new Date(now()).toISOString(), event, outcome,
      durationMs: Math.max(0, now() - started),
      ...(reason ? { reason: String(redact(reason)) } : {}),
      ...(meta ? { meta: redact(meta) as Record<string, unknown> } : {})
    }
    try { deps.sink(e) } catch { /* logging must never break the call */ }
  }
  try {
    if (signal?.aborted) throw Object.assign(new Error('Cancelled before start'), { name: 'AbortError' })
    const guarded: Promise<T>[] = [fn(inner.signal)]
    guarded.push(new Promise<T>((_, reject) => {
      inner.signal.addEventListener('abort', () => reject(Object.assign(new Error('Cancelled'), { name: 'AbortError' })), { once: true })
      if (timeoutMs) timer = setTimeout(() => { timedOut = true; reject(new TraceTimeout(timeoutMs)); inner.abort() }, timeoutMs)
    }))
    const result = await Promise.race(guarded)
    const verdict = classify ? classify(result) : { outcome: 'ok' as TraceOutcome }
    emit(verdict.outcome, verdict.reason)
    return result
  } catch (err) {
    if (timedOut) emit('timeout', `Timed out after ${timeoutMs} ms`)
    else if (err instanceof TraceDenied) emit('denied', err.message)
    else if (isAbort(err) || inner.signal.aborted) emit('cancelled', err instanceof Error ? err.message : 'cancelled')
    else emit('error', err instanceof Error ? err.message : String(err))
    throw err
  } finally {
    if (timer) clearTimeout(timer)
    signal?.removeEventListener('abort', onOuterAbort)
  }
}
