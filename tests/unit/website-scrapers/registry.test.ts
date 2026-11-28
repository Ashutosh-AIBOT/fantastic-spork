import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { registry, siteById, sitesOf, loadSources, siteRecordById } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/registry'

const fixture = join(process.cwd(), 'tests/unit/website-scrapers/fixtures/sources-small.json')

describe('slim registry', () => {
  it('has the exact counts and only the bundled fields', () => {
    expect(registry.stats).toEqual({ domainFiles: 101, sourceRows: 102412, uniqueUrls: 23605, hosts: 27798 })
    expect(registry.sites).toHaveLength(27813)
    expect(registry.sites[0]).not.toHaveProperty('sources')
  })
  it('filters by kind and looks up by id', () => {
    expect(sitesOf('source')).toHaveLength(27798)
    expect(sitesOf('job')).toHaveLength(15)
    expect(siteById('arxiv-org')?.host).toBe('arxiv.org')
  })
  it('loads per-source rows on demand from a file, not from the bundle', () => {
    expect(loadSources('example-org', fixture)[0].url).toBe('https://example.org/news')
    expect(loadSources('unknown', fixture)).toEqual([])
  })
  it('hydrates a full site record only when asked', async () => {
    const site = await siteRecordById('arxiv-org', fixture)
    expect(site?.id).toBe('arxiv-org')
    expect(Array.isArray(site?.sources)).toBe(true)
  })
})
