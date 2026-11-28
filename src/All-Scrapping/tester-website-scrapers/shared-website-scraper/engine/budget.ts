import { createHostCap } from './host-cap'
import { createTokenBucket } from './rate'

/** Combines the 30/min rate budget and per-host concurrency cap into one claim/release helper. */
export function createBudgetClaim(
  perMinute: number,
  perHost: Record<string, number> | undefined,
  hostOf: (siteId: string) => string,
  now: () => number
) {
  const bucket = createTokenBucket(perMinute, now)
  const hostCap = createHostCap(2, perHost)
  const active = new Map<string, string>()

  return {
    claim(siteId: string): boolean {
      if (bucket.available() <= 0) return false
      const h = hostOf(siteId)
      if (!hostCap.tryAcquire(h)) return false
      if (!bucket.tryTake()) { hostCap.release(h); return false }
      active.set(siteId, h)
      return true
    },
    release(siteId: string): void {
      const h = active.get(siteId)
      if (h !== undefined) { active.delete(siteId); hostCap.release(h) }
    }
  }
}
