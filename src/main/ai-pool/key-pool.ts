import type { AiPoolKeyState, AiPoolKeyStats, AiPoolStats, AiPriority } from '../../shared/ai-pool'

/**
 * The NVIDIA key pool (plan v4 §S.1). Each key has its own request budget (token bucket, `rpm` per minute) and a
 * concurrency cap. A key that is rate limited cools down, one with no credit left is off until the next UTC day, a
 * rejected key is off until it is tested again. Calls take the ready key with the most budget left, so use spreads
 * evenly, and your own requests (interactive) always go before background work, which may use at most
 * `backgroundShare` of each key's budget.
 */
export interface PoolKey { id: string; label: string; fingerprint: string; rpm: number; maxConcurrent: number }

export type CallOutcome =
  | { kind: 'ok' }
  /** Not the key's fault (bad request, cancelled by the person): no state change. */
  | { kind: 'neutral' }
  | { kind: 'rate-limited'; retryAfterMs?: number }
  | { kind: 'drained' }
  | { kind: 'invalid' }
  | { kind: 'error'; message?: string }

export interface Lease { key: PoolKey; done: (outcome: CallOutcome) => void }

export class NoKeyAvailableError extends Error {
  constructor(readonly nextReadyAt: number | null) {
    super(nextReadyAt ? `All NVIDIA keys are busy or cooling; the next one is ready at ${new Date(nextReadyAt).toLocaleTimeString()}.` : 'No NVIDIA key is ready (add or re-test a key in Settings → AI).')
    this.name = 'NoKeyAvailableError'
  }
}

interface Slot {
  key: PoolKey
  tokens: number
  refilledAt: number
  inFlight: number
  state: AiPoolKeyState
  until: number
  streak: number
  usedToday: number
  day: string
  lastError: string | null
}

interface PoolOptions {
  now?: () => number
  sleep?: (ms: number) => Promise<void>
  random?: () => number
  backgroundShare?: number
  log?: (line: string) => void
}

const utcDay = (t: number): string => new Date(t).toISOString().slice(0, 10)
const nextUtcDay = (t: number): number => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) }

export class KeyPool {
  private slots = new Map<string, Slot>()
  private interactiveWaiting = 0
  private readonly now: () => number
  private readonly sleep: (ms: number) => Promise<void>
  private readonly random: () => number
  private readonly log: (line: string) => void
  backgroundShare: number
  /** Most background requests per UTC day (AI-3); your own requests are never capped by it. */
  backgroundDailyCap = Number.POSITIVE_INFINITY
  private bg = { day: '', used: 0 }

  constructor(opts: PoolOptions = {}) {
    this.now = opts.now ?? Date.now
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)))
    this.random = opts.random ?? Math.random
    this.backgroundShare = opts.backgroundShare ?? 0.7
    this.log = opts.log ?? (() => undefined)
  }

  /** Replaces the key list; keys that stay keep their state and budget. */
  setKeys(keys: PoolKey[]): void {
    const next = new Map<string, Slot>()
    const t = this.now()
    for (const key of keys) {
      const old = this.slots.get(key.id)
      next.set(key.id, old ? { ...old, key, tokens: Math.min(old.tokens, key.rpm) } : { key, tokens: key.rpm, refilledAt: t, inFlight: 0, state: 'ready', until: 0, streak: 0, usedToday: 0, day: utcDay(t), lastError: null })
    }
    this.slots = next
  }

  get size(): number { return this.slots.size }

  /** Clears a key's cooling / drained / invalid state (after "Test" succeeded). */
  reset(id: string): void { const s = this.slots.get(id); if (s) { s.state = 'ready'; s.until = 0; s.streak = 0; s.lastError = null } }

  private refresh(s: Slot, t: number): void {
    const gained = ((t - s.refilledAt) * s.key.rpm) / 60_000
    s.tokens = Math.min(s.key.rpm, s.tokens + gained)
    s.refilledAt = t
    if (s.day !== utcDay(t)) { s.day = utcDay(t); s.usedToday = 0 }
    if ((s.state === 'cooling' || s.state === 'error' || s.state === 'drained') && t >= s.until) { s.state = 'ready'; s.until = 0 }
  }

  /** Budget left for this priority (background keeps (1 − share) of the bucket free for you). */
  private usable(s: Slot, priority: AiPriority): number {
    return priority === 'interactive' ? s.tokens : s.tokens - s.key.rpm * (1 - this.backgroundShare)
  }

  private pick(priority: AiPriority, exclude: ReadonlySet<string>): Slot | null {
    const t = this.now()
    let best: Slot | null = null
    for (const s of this.slots.values()) {
      this.refresh(s, t)
      if (exclude.has(s.key.id) || s.state !== 'ready' || s.inFlight >= s.key.maxConcurrent || this.usable(s, priority) < 1 - 1e-9) continue
      if (!best || s.tokens > best.tokens + 1e-9 || (Math.abs(s.tokens - best.tokens) <= 1e-9 && s.refilledAt < best.refilledAt)) best = s
    }
    return best
  }

  /** When the soonest key could take this call (null: none ever will without a person, e.g. all invalid). */
  private nextReadyAt(priority: AiPriority, exclude: ReadonlySet<string>): number | null {
    const t = this.now()
    let soonest: number | null = null
    for (const s of this.slots.values()) {
      if (exclude.has(s.key.id) || s.state === 'invalid') continue
      let at = s.state === 'ready' ? t : s.until
      const missing = 1 - 1e-9 - this.usable(s, priority)
      if (missing > 0) at = Math.max(at, t + Math.ceil((missing * 60_000) / s.key.rpm))
      if (s.inFlight >= s.key.maxConcurrent) at = Math.max(at, t + 50)
      soonest = soonest === null ? at : Math.min(soonest, at)
    }
    return soonest
  }

  /** Waits (up to `deadlineMs`) for a key; throws NoKeyAvailableError when none will be ready in time. */
  async acquire(priority: AiPriority, opts: { deadlineMs?: number; exclude?: ReadonlySet<string>; signal?: AbortSignal } = {}): Promise<Lease> {
    const exclude = opts.exclude ?? new Set<string>()
    const deadline = this.now() + (opts.deadlineMs ?? 20_000)
    if (priority === 'background') {
      const day = utcDay(this.now())
      if (this.bg.day !== day) this.bg = { day, used: 0 }
      if (this.bg.used >= this.backgroundDailyCap) throw new NoKeyAvailableError(nextUtcDay(this.now()))
    }
    if (priority === 'interactive') this.interactiveWaiting += 1
    try {
      for (;;) {
        if (opts.signal?.aborted) { const e = new Error('The operation was aborted'); e.name = 'AbortError'; throw e }
        const s = priority === 'background' && this.interactiveWaiting > 0 ? null : this.pick(priority, exclude)
        if (s) { if (priority === 'background') this.bg.used += 1; return this.lease(s) }
        const at = this.nextReadyAt(priority, exclude)
        if (at === null || at > deadline) throw new NoKeyAvailableError(at)
        await this.sleep(Math.max(10, Math.min(250, at - this.now())))
      }
    } finally {
      if (priority === 'interactive') this.interactiveWaiting -= 1
    }
  }

  private lease(s: Slot): Lease {
    s.tokens -= 1; s.inFlight += 1; s.usedToday += 1
    let settled = false
    return { key: s.key, done: (outcome) => { if (settled) return; settled = true; s.inFlight -= 1; this.settle(s, outcome) } }
  }

  private settle(s: Slot, o: CallOutcome): void {
    const t = this.now()
    const jitter = (ms: number): number => Math.round(ms * (0.85 + this.random() * 0.3))
    switch (o.kind) {
      case 'ok': s.streak = 0; s.lastError = null; return
      case 'neutral': return
      case 'rate-limited':
        s.streak += 1; s.state = 'cooling'
        s.until = t + (o.retryAfterMs ?? jitter(Math.min(60_000, 2000 * 2 ** (s.streak - 1))))
        s.lastError = 'rate limited (429)'; break
      case 'drained': s.state = 'drained'; s.until = nextUtcDay(t); s.lastError = 'no credit left'; break
      case 'invalid': s.state = 'invalid'; s.until = 0; s.lastError = 'key rejected (401/403)'; break
      case 'error':
        s.streak += 1; s.state = 'error'
        s.until = t + jitter(Math.min(30_000, 5000 * 2 ** (s.streak - 1)))
        s.lastError = o.message?.slice(0, 120) ?? 'network or server error'; break
    }
    this.log(`NVIDIA key ${s.key.label} (${s.key.fingerprint}) → ${s.state}${s.until ? ` until ${new Date(s.until).toISOString()}` : ''}: ${s.lastError}`)
  }

  stats(): AiPoolStats {
    const t = this.now()
    const keys: AiPoolKeyStats[] = [...this.slots.values()].map((s) => {
      this.refresh(s, t)
      return { id: s.key.id, label: s.key.label, fingerprint: s.key.fingerprint, rpm: s.key.rpm, state: s.state, until: s.until || null, budgetLeft: Math.floor(s.tokens), inFlight: s.inFlight, usedToday: s.usedToday, lastError: s.lastError }
    })
    const count = (st: AiPoolKeyState): number => keys.filter((k) => k.state === st).length
    return { keys, capacityRpm: keys.reduce((n, k) => n + k.rpm, 0), ready: count('ready'), cooling: count('cooling') + count('error'), drained: count('drained'), invalid: count('invalid'), backgroundShare: this.backgroundShare, backgroundToday: this.bg.day === utcDay(t) ? this.bg.used : 0, backgroundDailyCap: Number.isFinite(this.backgroundDailyCap) ? this.backgroundDailyCap : null }
  }
}

/** What an NVIDIA error means for the key that made the call. */
export function outcomeOf(err: unknown): CallOutcome {
  if (err && typeof err === 'object' && 'name' in err && (err as Error).name === 'AbortError') return { kind: 'neutral' }
  const status = err && typeof err === 'object' && 'status' in err ? Number((err as { status: unknown }).status) : NaN
  if (status === 429) return { kind: 'rate-limited', retryAfterMs: (err as { retryAfterMs?: number }).retryAfterMs }
  if (status === 402) return { kind: 'drained' }
  if (status === 401 || status === 403) return { kind: 'invalid' }
  if (status >= 400 && status < 500) return { kind: 'neutral' }
  return { kind: 'error', message: err instanceof Error ? err.message : String(err) }
}

/** Whether another key could succeed where this one failed. */
export const retriable = (o: CallOutcome): boolean => o.kind === 'rate-limited' || o.kind === 'error' || o.kind === 'drained' || o.kind === 'invalid'
