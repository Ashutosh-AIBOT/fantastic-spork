import { parseAddress } from './address'
import type { A2AReply, A2ARequest, A2AStatus } from './types'

export const MAX_DEADLINE_MS = 120_000
const STATUSES: readonly A2AStatus[] = ['ok', 'denied', 'error', 'cancelled', 'timeout']

export interface RequestInput {
  from: string
  to: string
  intent: string
  args?: Record<string, unknown>
  permission?: string
  deadlineMs?: number
}

/** Build a request. `id` and `now` are injected so tests stay deterministic. */
export function createRequest(input: RequestInput, id: string, now: Date): A2ARequest {
  return {
    id, corr: id, from: input.from, to: input.to, intent: input.intent,
    args: input.args ?? {}, permission: input.permission,
    deadlineMs: Math.min(input.deadlineMs ?? 30_000, MAX_DEADLINE_MS),
    createdAt: now.toISOString()
  }
}

/** Problems with a request, in plain words. A request may never cross cards. */
export function validateRequest(r: A2ARequest): string[] {
  const errors: string[] = []
  const from = parseAddress(r?.from)
  const to = parseAddress(r?.to)
  if (!from) errors.push('from is not a valid agent address.')
  if (!to) errors.push('to is not a valid agent address.')
  if (from && to && from.cardId !== to.cardId) errors.push('a request cannot cross cards.')
  if (!r?.intent) errors.push('intent is required.')
  if (!r?.corr) errors.push('corr is required.')
  if (!(r?.deadlineMs > 0) || r.deadlineMs > MAX_DEADLINE_MS) errors.push(`deadlineMs must be 1-${MAX_DEADLINE_MS}.`)
  return errors
}

export function makeReply(
  req: A2ARequest, status: A2AStatus, durationMs: number, extra: { result?: unknown; reason?: string } = {}
): A2AReply {
  if (!STATUSES.includes(status)) throw new Error('Unknown status.')
  return { corr: req.corr, from: req.to, to: req.from, status, durationMs, ...extra }
}
