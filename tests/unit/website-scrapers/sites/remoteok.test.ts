import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import scrape from '../../../../src/All-Scrapping/suites-collection/jobportals-scrapper/sites/remoteok/main/scrape'
import type { PoliteHttp } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const fixture = readFileSync(join(process.cwd(), 'src/All-Scrapping/suites-collection/jobportals-scrapper/sites/remoteok/tests/fixtures/jobs.json'), 'utf8')
const http: PoliteHttp = { get: async () => ({ status: 200, body: fixture, finalUrl: '', contentType: 'application/json' }) }

describe('remoteok demo', () => {
  it('maps the real saved API response to the exact job shape', async () => {
    const out = await scrape(http, 'remoteok', 'remoteok-jobs', () => Date.parse('2026-11-17T10:00:00Z'))
    expect(out).toHaveLength(2)
    expect(out[0]).toEqual({
      title: 'Global Partnerships BD Lead',
      url: 'https://remoteOK.com/remote-jobs/remote-global-partnerships-bd-lead-fuku-1137796',
      publishedAt: '2026-11-13T08:00:21+00:00',
      snippet: 'About the Role We are looking for a Global Partnerships BD Lead to develop and manage strategic partnerships across priority global markets. Working closely with the Global Marketing team and local te',
      sourceId: 'remoteok-jobs',
      siteId: 'remoteok',
      hash: '06b7d7e613b13c8a',
      fetchedAt: '2026-11-17T10:00:00.000Z',
      company: 'Fuku',
      location: 'Paris',
      remote: true,
      salaryText: null,
      postedAt: '2026-11-13T08:00:21+00:00',
      applyUrl: 'https://remoteOK.com/remote-jobs/remote-global-partnerships-bd-lead-fuku-1137796'
    })
  })
})
