import { describe, expect, it } from 'vitest'
import { createFetcher, RobotsDenied } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/http/fetcher'
import { RateLimiter } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/http/rate-limit'

describe('RateLimiter', () => {
  it('spaces two requests to the same host', async () => {
    let t = 0
    const limiter = new RateLimiter(2000, 4, () => t)
    const a = await limiter.take('x.com'); t = 500
    let acquired = false
    const pending = limiter.take('x.com').then((release) => { acquired = true; release() })
    await Promise.resolve(); await new Promise((r) => setTimeout(r, 10))
    expect(acquired).toBe(false)
    t = 2500
    await pending
    expect(acquired).toBe(true)
    a()
  })
})

const openRobots = { allows: async () => ({ allowed: true }) }
const limiter = () => new RateLimiter(0, 4, () => 0)

describe('createFetcher', () => {
  it('never fetches a robots-disallowed URL and surfaces the matched rule', async () => {
    let calls = 0
    const fetchImpl = (async () => { calls++; return new Response('should not happen') }) as typeof fetch
    const http = createFetcher({
      limiter: limiter(), fetchImpl,
      robots: { allows: async () => ({ allowed: false, rule: 'Disallow: /api/' }) }
    })
    await expect(http.get('https://x.com/api/jobs')).rejects.toBeInstanceOf(RobotsDenied)
    await expect(http.get('https://x.com/api/jobs')).rejects.toMatchObject({ rule: 'Disallow: /api/' })
    expect(calls).toBe(0)
  })
  it('maps a 403 into a blocked response with an empty body', async () => {
    const fetchImpl = (async () => new Response('', { status: 403 })) as typeof fetch
    const http = createFetcher({ limiter: limiter(), robots: openRobots, fetchImpl })
    const res = await http.get('https://x.com/a')
    expect(res.status).toBe(403)
    expect(res.body).toBe('')
  })
  it('returns an ok body with its final URL and content type', async () => {
    const fetchImpl = (async () => new Response('hello', {
      status: 200, headers: { 'content-type': 'text/plain' }
    })) as typeof fetch
    const http = createFetcher({ limiter: limiter(), robots: openRobots, fetchImpl })
    expect(await http.get('https://x.com/a')).toMatchObject({
      status: 200, body: 'hello', contentType: 'text/plain'
    })
  })
})
