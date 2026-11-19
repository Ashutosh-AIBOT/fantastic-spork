import { describe, expect, it } from 'vitest'
import { createRobots, parseRobots } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/http/robots'
import type { PoliteHttp } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/types'
const http = (body: string, status = 200): PoliteHttp => ({
  get: async () => ({ status, body, finalUrl: '', contentType: 'text/plain' })
})
describe('robots', () => {
  it('denies a path with the matched rule', async () => {
    const robots = createRobots(http('User-agent: *\nDisallow: /api/'))
    expect(await robots.allows('https://x.com/api/jobs')).toEqual({ allowed: false, rule: 'Disallow: /api/' })
  })
  it('allows when robots.txt is missing', async () => {
    expect(await createRobots(http('', 404)).allows('https://y.com/a')).toEqual({ allowed: true })
  })
  it('(a) uses the longest matching rule, Allow wins a tie', () => {
    const text = 'User-agent: *\nDisallow: /\nAllow: /public/'
    expect(parseRobots(text, '/public/a')).toEqual({ allowed: true, rule: 'Allow: /public/' })
    expect(parseRobots(text, '/private/a')).toEqual({ allowed: false, rule: 'Disallow: /' })
    expect(parseRobots('User-agent: *\nDisallow: /a\nAllow: /a', '/a')).toEqual({ allowed: true, rule: 'Allow: /a' })
  })
  it('(b) prefers our own user-agent group over the wildcard group', () => {
    const text = 'User-agent: *\nDisallow: /\n\nUser-agent: CosmicBrowserScraper\nAllow: /'
    expect(parseRobots(text, '/a', 'CosmicBrowserScraper/1.0')).toEqual({ allowed: true, rule: 'Allow: /' })
    expect(parseRobots(text, '/a', 'OtherBot')).toEqual({ allowed: false, rule: 'Disallow: /' })
  })
  it('(c) keeps "User-agent: *" when a bingbot line follows in the same group', () => {
    const text = 'User-agent: *\nUser-agent: bingbot\nDisallow: /secret'
    expect(parseRobots(text, '/secret', 'CosmicBrowserScraper')).toEqual({ allowed: false, rule: 'Disallow: /secret' })
  })
  it('(d) honours * and $ in paths', () => {
    const text = 'User-agent: *\nDisallow: /private/*\nAllow: /private/public$.pdf'
    expect(parseRobots(text, '/private/file.pdf')).toEqual({ allowed: false, rule: 'Disallow: /private/*' })
    expect(parseRobots(text, '/private/public$.pdf')).toEqual({ allowed: true, rule: 'Allow: /private/public$.pdf' })
  })
  it('caches a 4xx as allowed for 24 h', async () => {
    let calls = 0
    const r = createRobots({ get: async () => { calls++; return { status: 404, body: '', finalUrl: '', contentType: '' } } })
    expect(await r.allows('https://fourxx.test/a')).toEqual({ allowed: true })
    expect(await r.allows('https://fourxx.test/b')).toEqual({ allowed: true })
    expect(calls).toBe(1)
  })
  it('treats 5xx as degraded and disallowed, cached for 1 h', async () => {
    let t = 0
    let calls = 0
    const r = createRobots({ get: async () => { calls++; return { status: 503, body: '', finalUrl: '', contentType: '' } } }, () => t)
    const first = await r.allows('https://fivexx.test/a')
    expect(first.allowed).toBe(false)
    expect(first.degraded).toBe(true)
    t = 30 * 60 * 1000
    const second = await r.allows('https://fivexx.test/b')
    expect(second.allowed).toBe(false)
    expect(second.degraded).toBe(true)
    expect(calls).toBe(1)
  })
  it('never throws on a network error', async () => {
    const r = createRobots({ get: async () => { throw new Error('offline') } })
    const out = await r.allows('https://offline.test/a')
    expect(out.allowed).toBe(false)
    expect(out.degraded).toBe(true)
  })
})
