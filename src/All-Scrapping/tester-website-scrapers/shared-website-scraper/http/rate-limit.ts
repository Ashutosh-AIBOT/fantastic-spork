interface Waiter {
  host: string
  resolve: (release: () => void) => void
  reject: (error: Error) => void
  signal?: AbortSignal
  onAbort?: () => void
}

/** A real FIFO queue: no polling loop, no dead waiter array. Slots are handed
 * to the next eligible waiter on release or when a per-host cooldown expires. */
export class RateLimiter {
  private last = new Map<string, number>()
  private active = 0
  private waiting: Waiter[] = []
  private wake?: ReturnType<typeof setTimeout>
  private wakeAt = Infinity
  private pumping = false

  private scheduleWake(ms: number): void {
    if (ms <= 0) { this.pump(); return }
    if (ms >= this.wakeAt) return
    if (this.wake) clearTimeout(this.wake)
    this.wakeAt = ms
    this.wake = setTimeout(() => { this.wakeAt = Infinity; this.pump() }, Math.max(1, ms))
  }

  constructor(
    private perHostMs = 2000,
    private maxConcurrent = 4,
    private now: () => number = () => Date.now()
  ) {}

  private remaining(host: string): number {
    const at = this.last.get(host)
    return at === undefined ? 0 : this.perHostMs - (this.now() - at)
  }

  private grant(w: Waiter): void {
    this.active++
    this.last.set(w.host, this.now())
    let released = false
    w.resolve(() => {
      if (released) return
      released = true
      this.active--
      this.pump()
    })
  }

  private remove(w: Waiter): void {
    const i = this.waiting.indexOf(w)
    if (i >= 0) this.waiting.splice(i, 1)
    if (w.signal && w.onAbort) w.signal.removeEventListener('abort', w.onAbort)
  }

  private pump(): void {
    if (this.pumping) return
    this.pumping = true
    if (this.wake) { clearTimeout(this.wake); this.wake = undefined }
    this.wakeAt = Infinity
    try {
      let nextDelay = Infinity
      for (const w of [...this.waiting]) {
        if (w.signal?.aborted) {
          this.remove(w)
          w.reject(new Error('aborted'))
          continue
        }
        const wait = this.remaining(w.host)
        if (this.active < this.maxConcurrent && wait <= 0) {
          this.remove(w)
          this.grant(w)
          continue
        }
        if (wait > 0 && wait < nextDelay) nextDelay = wait
      }
      if (Number.isFinite(nextDelay)) this.scheduleWake(nextDelay)
    } finally { this.pumping = false }
  }

  take(host: string, signal?: AbortSignal): Promise<() => void> {
    if (signal?.aborted) return Promise.reject(new Error('aborted'))
    return new Promise<() => void>((resolve, reject) => {
      const wait = this.remaining(host)
      if (this.active < this.maxConcurrent && wait <= 0) {
        this.grant({ host, resolve, reject, signal })
        return
      }
      const w: Waiter = { host, resolve, reject, signal }
      w.onAbort = () => { this.remove(w); reject(new Error('aborted')) }
      signal?.addEventListener('abort', w.onAbort, { once: true })
      this.waiting.push(w)
      if (wait > 0) this.scheduleWake(wait)
      else this.pump()
    })
  }
}
