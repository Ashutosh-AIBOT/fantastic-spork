import type { PoliteHttp } from '../types'
import type { RateLimiter } from './rate-limit'

const MAX_RETRY_AFTER_MS = 60_000

/** Retry-After delta-seconds, or an HTTP-date; clamped to [0, 60s]. */
export function retryDelayMs(header: string, now: () => number = Date.now): number {
  const seconds = Number(header)
  const ms = Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : Date.parse(header) - now()
  return Number.isFinite(ms) ? Math.min(Math.max(0, ms), MAX_RETRY_AFTER_MS) : 0
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    // An already-aborted signal never fires addEventListener('abort'), so reject up front.
    if (signal?.aborted) { reject(new Error('aborted')); return }
    const t = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve() }, ms)
    const onAbort = () => { clearTimeout(t); reject(new Error('aborted')) }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export class RobotsDenied extends Error {
  constructor(public readonly rule: string) { super(`robots.txt ${rule}`); this.name = 'RobotsDenied' }
}
export function createFetcher(deps: {
  limiter: RateLimiter
  robots: { allows(url: string): Promise<{ allowed: boolean; rule?: string }> }
  fetchImpl?: typeof fetch
  now?: () => number
}): PoliteHttp {
  const fetchImpl = deps.fetchImpl ?? fetch
  return {
    async get(url, opts = {}) {
      const decision = await deps.robots.allows(url)
      if (!decision.allowed) throw new RobotsDenied(decision.rule ?? 'denied')
      const release = await deps.limiter.take(new URL(url).hostname, opts.signal)
      try {
        let last: unknown
        for (let attempt = 0; attempt < 3; attempt++) {
          if (opts.signal?.aborted) throw new Error('aborted')
          // Per-attempt timeout: a long Retry-After wait must not abort the next fetch.
          const controller = new AbortController()
          const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15000)
          const onAbort = () => controller.abort()
          opts.signal?.addEventListener('abort', onAbort, { once: true })
          try {
            const res = await fetchImpl(url, {
              method: 'GET', headers: { 'User-Agent': 'CosmicBrowserScraper/1.0 (+https://cosmic.local/contact)', Accept: '*/*' },
              signal: controller.signal, redirect: 'follow'
            })
            const body = await res.text()
            if (body.length > 2_000_000) throw new Error('body too large')
            const retryAfter = res.headers.get('retry-after')
            const blocked = { status: res.status, body: '', finalUrl: res.url, contentType: '' }
            if (res.status === 403 || (res.status === 429 && !retryAfter)) return blocked
            if ((res.status === 429 || res.status === 503) && retryAfter) {
              last = new Error(`HTTP ${res.status}`)
              clearTimeout(timer); opts.signal?.removeEventListener('abort', onAbort)
              if (attempt === 2) return blocked
              await sleep(retryDelayMs(retryAfter, deps.now), opts.signal)
              continue
            }
            if (res.ok) return { status: res.status, body, finalUrl: res.url, contentType: res.headers.get('content-type') ?? '' }
            last = new Error(`HTTP ${res.status}`)
          } catch (e) {
            // Aborting a wait is terminal: never turn it into another attempt.
            if (opts.signal?.aborted) throw e
            last = e
          } finally { clearTimeout(timer); opts.signal?.removeEventListener('abort', onAbort) }
          if (attempt < 2) await sleep(400 * 2 ** attempt, opts.signal)
        }
        throw last instanceof Error ? last : new Error(String(last))
      } finally { release() }
    }
  }
}
