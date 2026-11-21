import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { scraperContact, scraperUserAgent } from '../../../src/shared/scraper-contact'
import { createFetcher, createRawFetcher, retryDelayMs, RobotsDenied } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/http/fetcher'
import { createRobots } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/http/robots'
import { RateLimiter } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/http/rate-limit'

describe('RateLimiter', () => {
  it('spaces two requests to the same host', async () => {
    const limiter = new RateLimiter(30, 4)
    const a = await limiter.take('x.com')
    const started = Date.now()
    const releaseB = await limiter.take('x.com')
    expect(Date.now() - started).toBeGreaterThanOrEqual(20)
    releaseB(); a()
  }, 2000)
  it('never exceeds the global cap across 100 hosts', async () => {
    const limiter = new RateLimiter(0, 4)
    let active = 0
    let peak = 0
    const releases: Array<() => void> = []
    const pending = Array.from({ length: 100 }, (_, i) => limiter.take(`host-${i}.test`).then((r) => {
      releases.push(r); active++; peak = Math.max(peak, active)
      return new Promise<void>((done) => setTimeout(() => { r(); active--; done() }, 1))
    }))
    await Promise.all(pending)
    expect(peak).toBeLessThanOrEqual(4)
    expect(releases).toHaveLength(100)
  }, 5000)
  it('rejects an already-aborted queued request', async () => {
    const limiter = new RateLimiter(100, 1)
    const first = await limiter.take('abort.test')
    const ac = new AbortController()
    const pending = limiter.take('abort.test', ac.signal)
    ac.abort()
    await expect(pending).rejects.toThrow(/abort/i)
    first()
  })
})

const CONTACT = 'https://scraper.orbitdashboards.dev/contact'
beforeAll(() => { process.env.COSMIC_SCRAPER_CONTACT_URL = CONTACT })
afterAll(() => { delete process.env.COSMIC_SCRAPER_CONTACT_URL })

const openRobots = { allows: async () => ({ allowed: true }) }
const limiter = () => new RateLimiter(0, 4, () => 0)

describe('scraper contact', () => {
  it('refuses a made-up local contact', () => {
    expect(() => scraperContact('https://cosmic.local/contact')).toThrow(/real contact URL/)
    expect(() => scraperContact('')).toThrow(/real contact URL/)
  })
  it('sends the configured contact in the User-Agent', async () => {
    let seen = ''
    const fetchImpl = (async (_u: string, init?: RequestInit) => {
      seen = String((init?.headers as Record<string, string>)['User-Agent'])
      return new Response('ok')
    }) as typeof fetch
    await createFetcher({ limiter: limiter(), robots: openRobots, fetchImpl }).get('https://x.com/ua')
    expect(seen).toBe(scraperUserAgent(CONTACT))
    expect(seen).toContain(CONTACT)
  })
})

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
  it('honours Retry-After on a 429 and succeeds on the retry', async () => {
    let calls = 0
    const fetchImpl = (async () => {
      calls++
      return calls === 1
        ? new Response('', { status: 429, headers: { 'Retry-After': '1' } })
        : new Response('ok', { status: 200, headers: { 'content-type': 'text/plain' } })
    }) as typeof fetch
    const http = createFetcher({ limiter: limiter(), robots: openRobots, fetchImpl })
    const started = Date.now()
    const res = await http.get('https://x.com/rate-limited')
    expect(calls).toBe(2)
    expect(res).toMatchObject({ status: 200, body: 'ok' })
    expect(Date.now() - started).toBeGreaterThanOrEqual(900)
  }, 5000)
  it('terminates on abort during the Retry-After wait without a second fetch', async () => {
    let calls = 0
    let firstCalled!: () => void
    const firstCall = new Promise<void>((r) => { firstCalled = r })
    const fetchImpl = (async () => {
      calls++
      firstCalled()
      return new Response('', { status: 429, headers: { 'Retry-After': '1' } })
    }) as typeof fetch
    const http = createFetcher({ limiter: limiter(), robots: openRobots, fetchImpl })
    const ac = new AbortController()
    const pending = http.get('https://x.com/abort-wait', { signal: ac.signal })
    await firstCall
    await new Promise((r) => setTimeout(r, 20))
    ac.abort()
    await expect(pending).rejects.toThrow(/abort/i)
    expect(calls).toBe(1)
  })
  it('does not fetch at all when the caller signal is already aborted', async () => {
    let calls = 0
    const fetchImpl = (async () => { calls++; return new Response('ok') }) as typeof fetch
    const http = createFetcher({ limiter: limiter(), robots: openRobots, fetchImpl })
    const ac = new AbortController(); ac.abort()
    await expect(http.get('https://x.com/pre-aborted', { signal: ac.signal })).rejects.toThrow(/abort/i)
    expect(calls).toBe(0)
  })
  it('returns the terminal blocked response for a 429 without Retry-After', async () => {
    let calls = 0
    const fetchImpl = (async () => { calls++; return new Response('', { status: 429 }) }) as typeof fetch
    const http = createFetcher({ limiter: limiter(), robots: openRobots, fetchImpl })
    const res = await http.get('https://x.com/no-header')
    expect(res.status).toBe(429)
    expect(res.body).toBe('')
    expect(calls).toBe(1)
  })
  it('does not recurse: robots.txt is fetched through the raw path, not the checked one', async () => {
    let fetches = 0
    const fetchImpl = (async (url: string) => {
      fetches++
      return String(url).endsWith('/robots.txt')
        ? new Response('User-agent: *\nAllow: /', { headers: { 'content-type': 'text/plain' } })
        : new Response('ok', { headers: { 'content-type': 'text/plain' } })
    }) as typeof fetch
    const raw = createRawFetcher({ limiter: limiter(), fetchImpl })
    const base = createRobots(raw)
    let allowsCalls = 0
    const robots = { allows: async (url: string) => { allowsCalls++; return base.allows(url) } }
    const http = createFetcher({ limiter: limiter(), robots, fetchImpl })
    expect((await http.get('https://norecurse.test/page')).body).toBe('ok')
    expect(allowsCalls).toBe(1)
    expect(fetches).toBe(2)
  })
})

describe('retry classification', () => {
  it('never retries a 404 or other terminal 4xx', async () => {
    let calls = 0
    const fetchImpl = (async () => { calls++; return new Response('', { status: 404 }) }) as typeof fetch
    const http = createFetcher({ limiter: limiter(), robots: openRobots, fetchImpl })
    expect((await http.get('https://x.com/missing')).status).toBe(404)
    expect(calls).toBe(1)
  })
  it('retries a 5xx without Retry-After', async () => {
    let calls = 0
    const fetchImpl = (async () => {
      calls++
      return calls === 1 ? new Response('', { status: 500 }) : new Response('ok', { status: 200 })
    }) as typeof fetch
    const http = createFetcher({ limiter: limiter(), robots: openRobots, fetchImpl })
    expect((await http.get('https://x.com/flaky')).status).toBe(200)
    expect(calls).toBe(2)
  }, 5000)
})

describe('bounded body', () => {
  it('streams the body and cancels as soon as the 2 MB limit is passed', async () => {
    let cancelled = false
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(2_000_001))
      },
      cancel() { cancelled = true }
    })
    const fetchImpl = (async () => new Response(body, { status: 200 })) as typeof fetch
    const http = createFetcher({ limiter: limiter(), robots: openRobots, fetchImpl })
    await expect(http.get('https://x.com/huge')).rejects.toThrow(/body too large/)
    expect(cancelled).toBe(true)
  })
})

describe('retryDelayMs', () => {
  it('parses seconds, HTTP-dates and clamps to a sane maximum', () => {
    expect(retryDelayMs('2')).toBe(2000)
    expect(retryDelayMs('120')).toBe(60000)
    expect(retryDelayMs('-5')).toBe(0)
    expect(retryDelayMs('not-a-date')).toBe(0)
    const at = Date.UTC(2026, 0, 1, 0, 0, 0)
    expect(retryDelayMs(new Date(at + 3000).toUTCString(), () => at)).toBe(3000)
    expect(retryDelayMs(new Date(at - 5000).toUTCString(), () => at)).toBe(0)
  })
})

describe('the reader works without a contact address', () => {
  it('says it is a read-only personal reader when there is none, and names the contact when there is one', async () => {
    const { readerUserAgent } = await import('../../../src/shared/scraper-contact')
    expect(readerUserAgent('')).toBe('CosmicBrowserScraper/1.0 (read-only personal reader)'); expect(readerUserAgent('http://localhost/x')).toContain('personal reader')
    expect(readerUserAgent('https://real.site/contact')).toBe('CosmicBrowserScraper/1.0 (+https://real.site/contact)')
  })
})
