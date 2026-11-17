import type { PoliteHttp } from '../types'
import type { RateLimiter } from './rate-limit'
import { createRawFetcher } from './raw'

export { retryDelayMs } from './raw'
export { createRawFetcher } from './raw'

export class RobotsDenied extends Error {
  constructor(public readonly rule: string) { super(`robots.txt ${rule}`); this.name = 'RobotsDenied' }
}
export class RobotsUnavailable extends Error {
  constructor(public readonly rule: string) { super(`robots.txt unavailable: ${rule}`); this.name = 'RobotsUnavailable' }
}

/** The checked GET path. Robots decisions come from createRobots(rawFetcher), never
 * from this fetcher, so a robots.txt request cannot recurse back through this check. */
export function createFetcher(deps: {
  limiter: RateLimiter
  robots: { allows(url: string): Promise<{ allowed: boolean; rule?: string; degraded?: boolean }> }
  fetchImpl?: typeof fetch
  now?: () => number
  contact?: string
}): PoliteHttp {
  const raw = createRawFetcher(deps)
  return {
    async get(url, opts = {}) {
      const decision = await deps.robots.allows(url)
      if (!decision.allowed) throw new RobotsDenied(decision.rule ?? 'denied')
      if (decision.degraded) throw new RobotsUnavailable(decision.rule ?? 'unavailable')
      return raw.get(url, opts)
    }
  }
}
