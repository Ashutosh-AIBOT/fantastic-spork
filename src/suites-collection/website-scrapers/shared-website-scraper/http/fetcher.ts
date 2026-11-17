import type { PoliteHttp } from '../types'
import type { RateLimiter } from './rate-limit'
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
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15000)
      try {
        opts.signal?.addEventListener('abort', () => controller.abort(), { once: true })
        let last: unknown
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const res = await fetchImpl(url, {
              method: 'GET', headers: { 'User-Agent': 'CosmicBrowserScraper/1.0 (+https://cosmic.local/contact)', Accept: '*/*' },
              signal: controller.signal, redirect: 'follow'
            })
            const body = await res.text()
            if (body.length > 2_000_000) throw new Error('body too large')
            if ([403, 429].includes(res.status)) return { status: res.status, body: '', finalUrl: res.url, contentType: '' }
            if (res.ok) return { status: res.status, body, finalUrl: res.url, contentType: res.headers.get('content-type') ?? '' }
            last = new Error(`HTTP ${res.status}`)
          } catch (e) { last = e }
          await new Promise((r) => setTimeout(r, 400 * 2 ** attempt))
        }
        throw last instanceof Error ? last : new Error(String(last))
      } finally { clearTimeout(timer); release() }
    }
  }
}
