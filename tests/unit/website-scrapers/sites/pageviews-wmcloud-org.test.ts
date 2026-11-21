import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import scrape, { dayPath } from '../../../../src/All-Scrapping/domains-scrapper/sites/pageviews-wmcloud-org/main/scrape'
import type { PoliteHttp, ScrapeItem } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const fixture = readFileSync(join(process.cwd(), 'src/All-Scrapping/domains-scrapper/sites/pageviews-wmcloud-org/tests/fixtures/top-2026-11-19.json'), 'utf8')
const T = Date.parse('2026-11-20T09:00:00Z') // yesterday is the 19th
const http = (status = 200, calls: string[] = []): PoliteHttp => ({ get: async (url) => { calls.push(url); return { status, body: status === 200 ? fixture : '', finalUrl: url, contentType: 'application/json' } } })

describe('Wikipedia Topviews', () => {
  it('asks the API for yesterday (UTC)', async () => {
    expect(dayPath(T)).toBe('2026/11/19'); const calls: string[] = []; await scrape(http(200, calls), 'pageviews-wmcloud-org', 'pageviews-wmcloud-org', () => T)
    expect(calls).toEqual(['https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/2026/11/19'])
  })
  it('turns the real answer into the 25 most viewed subjects, with views and rank, without the site\'s own pages', async () => {
    const out = (await scrape(http(), 'pageviews-wmcloud-org', 'pageviews-wmcloud-org', () => T)) as ScrapeItem[]
    expect(out).toHaveLength(25); expect(out.some((i) => /^(Main Page|Special:)/.test(i.title))).toBe(false)
    expect(out[0]).toMatchObject({ rank: 3, tag: 'EN', metric: { label: 'views', value: '750,227' }, title: 'Grand Theft Auto VI', url: 'https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI', publishedAt: '2026-11-19T00:00:00.000Z' })
    expect(new Set(out.map((i) => i.hash)).size).toBe(25)
  })
  it('a refused or failing API gives no made-up items', async () => {
    expect(await scrape(http(429), 'pageviews-wmcloud-org', 'pageviews-wmcloud-org', () => T)).toMatchObject({ items: [], blocked: 'Wikimedia answered 429.' }); expect(await scrape(http(500), 'pageviews-wmcloud-org', 'pageviews-wmcloud-org', () => T)).toEqual([])
  })
})
