import { randomUUID } from 'node:crypto'
import type { ApprovalsState, DecidedApproval, PendingApproval } from '../../shared/card-control'
import type { ToolArgs, ToolContext } from './types'

export type { DecidedApproval, PendingApproval } from '../../shared/card-control'

const TTL_MS = 24 * 60 * 60 * 1000
const MAX_PENDING = 50
const MAX_HISTORY = 100

/**
 * Actions an agent asked for that the person must approve first. Pending ones expire after 24 h.
 * The queue only stores and decides; running the approved action is the registry's job.
 * Deliberately in memory: an approval never survives an app restart, so nothing old runs by surprise.
 */
export class ApprovalQueue {
  private pending = new Map<string, PendingApproval>()
  private cards = new Map<string, ToolContext['card']>()
  private history: DecidedApproval[] = []

  constructor(private readonly now: () => number = Date.now, private readonly newId: () => string = randomUUID) {}

  propose(tool: string, title: string, args: ToolArgs, ctx: ToolContext): PendingApproval {
    this.expire()
    if (this.pending.size >= MAX_PENDING) throw new Error('too many actions are waiting for approval; ask the person to review them first')
    const t = this.now()
    const item: PendingApproval = { id: this.newId(), tool, title, args, personId: ctx.personId, caller: ctx.caller, requestedAt: new Date(t).toISOString(), expiresAt: new Date(t + TTL_MS).toISOString() }
    this.pending.set(item.id, item)
    if (ctx.card) this.cards.set(item.id, ctx.card)
    return item
  }

  list(): ApprovalsState {
    this.expire()
    return { pending: [...this.pending.values()], history: [...this.history].reverse() }
  }

  /** Takes a pending approval out of the queue for deciding; null when unknown or expired. */
  take(id: string): PendingApproval | null {
    this.expire()
    const item = this.pending.get(id) ?? null
    if (item) this.pending.delete(id)
    return item
  }

  /** Takes a pending approval along with the originating card context (`ctx.card`). */
  takeWithContext(id: string): { item: PendingApproval; card?: ToolContext['card'] } | null {
    const item = this.take(id)
    if (!item) return null
    const card = this.cards.get(id)
    this.cards.delete(id)
    return { item, ...(card ? { card } : {}) }
  }

  record(item: PendingApproval, decision: DecidedApproval['decision'], outcome?: DecidedApproval['outcome']): DecidedApproval {
    this.cards.delete(item.id)
    const done: DecidedApproval = { ...item, decision, decidedAt: new Date(this.now()).toISOString(), ...(outcome ? { outcome } : {}) }
    this.history.push(done)
    if (this.history.length > MAX_HISTORY) this.history.splice(0, this.history.length - MAX_HISTORY)
    return done
  }

  private expire(): void {
    const t = this.now()
    for (const [id, item] of this.pending) {
      if (Date.parse(item.expiresAt) <= t) { this.pending.delete(id); this.cards.delete(id); this.record(item, 'expired') }
    }
  }
}
