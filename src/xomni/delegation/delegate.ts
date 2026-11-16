import { makeReply, parseAddress, validateRequest, type A2AReply, type A2ARequest } from '../../shared/a2a'
import { TraceDenied, type TraceOptions } from '../../shared/trace'
import type { ChildAgents, ChildResult } from './registry'

export interface DelegateDeps {
  agents: ChildAgents
  /** Runs a call inside the trace (exactly one terminal event). Normally `traceHub.run`. */
  run: <T>(options: TraceOptions, fn: (signal: AbortSignal) => Promise<T>) => Promise<T>
  /** Return a refusal (e.g. power not added) to deny the request before it reaches the child agent. */
  check?: (request: A2ARequest) => string | null
  now?: () => number
  /** Cancel from outside (card closed, user pressed stop). */
  signal?: AbortSignal
  companyId?: string
}

/** Send one request to a child agent. Always returns a reply; it never throws. */
export async function delegate(request: A2ARequest, deps: DelegateDeps): Promise<A2AReply> {
  const now = deps.now ?? Date.now
  const started = now()
  const reply = (status: A2AReply['status'], extra: { result?: unknown; reason?: string } = {}): A2AReply =>
    makeReply(request, status, Math.max(0, now() - started), extra)
  const problems = validateRequest(request)
  const to = parseAddress(request.to)
  const base: TraceOptions = {
    event: `a2a.${request.intent}`, corr: request.corr, companyId: deps.companyId, cardId: to?.cardId,
    suiteId: to?.agent, controller: to?.agent, signal: deps.signal, timeoutMs: request.deadlineMs,
    classify: (r) => ((r as ChildResult).status === 'ok' ? { outcome: 'ok' } : { outcome: (r as ChildResult).status === 'denied' ? 'denied' : 'error', reason: (r as ChildResult).reason })
  }
  try {
    const result = await deps.run(base, async (signal) => {
      if (problems.length > 0) throw new TraceDenied(problems.join(' '))
      const refusal = deps.check?.(request)
      if (refusal) throw new TraceDenied(refusal)
      const handler = deps.agents.get(request.to)
      if (!handler) throw new Error(`No agent is registered at ${request.to}.`)
      return handler(request, signal)
    })
    return reply(result.status, { result: result.result, reason: result.reason })
  } catch (err) {
    const name = err instanceof Error ? err.name : ''
    const reason = err instanceof Error ? err.message : String(err)
    if (err instanceof TraceDenied) return reply('denied', { reason })
    if (name === 'TraceTimeout') return reply('timeout', { reason })
    if (name === 'AbortError') return reply('cancelled', { reason })
    return reply('error', { reason })
  }
}
