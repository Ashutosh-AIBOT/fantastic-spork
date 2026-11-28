import { describe, expect, it } from 'vitest'
import { createTokenBucket } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

describe('token bucket rate budget', () => {
  it('allows burst of 30 at t=0, refills after 60s, and never exceeds 30 in any rolling 60s window', () => {
    let now = 1_000_000
    const bucket = createTokenBucket(30, () => now)

    let taken0 = 0
    for (let i = 0; i < 100; i++) {
      if (bucket.tryTake()) taken0++
    }
    expect(taken0).toBe(30)
    expect(bucket.available()).toBe(0)

    now += 60_000
    let taken60 = 0
    for (let i = 0; i < 100; i++) {
      if (bucket.tryTake()) taken60++
    }
    expect(taken60).toBe(30)

    // Simulate 10 minutes in 1s steps trying aggressively every step
    const log: number[] = []
    now += 60_000
    for (let s = 0; s < 600; s++) {
      for (let k = 0; k < 5; k++) {
        if (bucket.tryTake()) log.push(now)
      }
      const cutoff = now - 60_000
      const inWindow = log.filter((t) => t > cutoff).length
      expect(inWindow).toBeLessThanOrEqual(30)
      now += 1000
    }
  })
})
