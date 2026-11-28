import { describe, expect, it } from 'vitest'
import { createHostCap } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

describe('per-host concurrency cap', () => {
  it('caps a host at 2 by default, releases cleanly, and supports per-host overrides', () => {
    const cap = createHostCap(2, { 'api.gdeltproject.org': 6 })
    expect(cap.tryAcquire('example.com')).toBe(true)
    expect(cap.tryAcquire('example.com')).toBe(true)
    expect(cap.tryAcquire('example.com')).toBe(false)
    expect(cap.running('example.com')).toBe(2)

    expect(cap.tryAcquire('other.com')).toBe(true)
    expect(cap.running('other.com')).toBe(1)

    cap.release('example.com')
    expect(cap.running('example.com')).toBe(1)
    expect(cap.tryAcquire('example.com')).toBe(true)

    for (let i = 0; i < 6; i++) {
      expect(cap.tryAcquire('api.gdeltproject.org')).toBe(true)
    }
    expect(cap.tryAcquire('api.gdeltproject.org')).toBe(false)
  })
})
