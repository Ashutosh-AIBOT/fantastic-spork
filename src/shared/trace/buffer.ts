import { TRACE_TTL_MS, type TraceEvent, type TraceScope } from './types'

export interface TraceBufferOptions {
  ttlMs?: number
  maxPerScope?: number
  now?: () => number
}

export interface TraceFilter {
  outcome?: TraceEvent['outcome']
  suiteId?: string
  corr?: string
}

/** Keeps the last 15 minutes of events per company and scope. A company can never read another's events. */
export class TraceBuffer {
  private readonly ttl: number
  private readonly max: number
  private readonly now: () => number
  private readonly scopes = new Map<string, TraceEvent[]>()

  constructor(options: TraceBufferOptions = {}) {
    this.ttl = options.ttlMs ?? TRACE_TTL_MS
    this.max = options.maxPerScope ?? 2000
    this.now = options.now ?? Date.now
  }

  /** Scopes an event belongs to. Events without a company are kept under a shared "_" company. */
  static scopesOf(event: TraceEvent): TraceScope[] {
    const out: TraceScope[] = ['global']
    if (event.cardId) out.push(`card:${event.cardId}`)
    if (event.hubId) out.push(`hub:${event.hubId}`)
    return out
  }

  add(event: TraceEvent): void {
    for (const scope of TraceBuffer.scopesOf(event)) {
      const key = `${event.companyId ?? '_'}|${scope}`
      const list = this.scopes.get(key) ?? []
      list.push(event)
      this.scopes.set(key, this.trimmed(list))
    }
  }

  read(companyId: string | undefined, scope: TraceScope, filter: TraceFilter = {}): TraceEvent[] {
    const key = `${companyId ?? '_'}|${scope}`
    const list = this.trimmed(this.scopes.get(key) ?? [])
    this.scopes.set(key, list)
    return list.filter(
      (e) =>
        (!filter.outcome || e.outcome === filter.outcome) &&
        (!filter.suiteId || e.suiteId === filter.suiteId) &&
        (!filter.corr || e.corr === filter.corr)
    )
  }

  /** Drop expired events everywhere (call on a timer so idle scopes do not hold memory). */
  prune(): void {
    for (const [key, list] of this.scopes) {
      const kept = this.trimmed(list)
      if (kept.length === 0) this.scopes.delete(key)
      else this.scopes.set(key, kept)
    }
  }

  /** Drop everything for one card, e.g. when the card is deleted. */
  clearCard(companyId: string | undefined, cardId: string): void {
    this.scopes.delete(`${companyId ?? '_'}|card:${cardId}`)
  }

  private trimmed(list: TraceEvent[]): TraceEvent[] {
    const cutoff = this.now() - this.ttl
    const fresh = list.filter((e) => Date.parse(e.ts) >= cutoff)
    return fresh.length > this.max ? fresh.slice(fresh.length - this.max) : fresh
  }
}
