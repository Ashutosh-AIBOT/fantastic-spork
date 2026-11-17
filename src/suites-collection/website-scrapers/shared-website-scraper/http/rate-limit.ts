export class RateLimiter {
  private last = new Map<string, number>()
  private active = 0
  private waiters: Array<() => void> = []
  constructor(
    private perHostMs = 2000,
    private maxConcurrent = 4,
    private now: () => number = () => Date.now()
  ) {}
  private async sleep(ms: number, signal?: AbortSignal): Promise<void> {
    if (ms <= 0) return
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve() }, ms)
      const onAbort = () => { clearTimeout(t); reject(new Error('aborted')) }
      signal?.addEventListener('abort', onAbort, { once: true })
    })
  }
  async take(host: string, signal?: AbortSignal): Promise<() => void> {
    for (;;) {
      if (this.active < this.maxConcurrent) {
        const wait = this.perHostMs - (this.now() - (this.last.get(host) ?? -Infinity))
        if (wait <= 0) {
          this.active++
          this.last.set(host, this.now())
          let released = false
          return () => {
            if (released) return
            released = true; this.active--
            const next = this.waiters.shift(); next?.()
          }
        }
      }
      await this.sleep(50, signal)
    }
  }
}
