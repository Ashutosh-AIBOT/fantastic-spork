import { describe, expect, it } from 'vitest'
import { createRobots } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/http/robots'
import type { PoliteHttp } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/types'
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
})
