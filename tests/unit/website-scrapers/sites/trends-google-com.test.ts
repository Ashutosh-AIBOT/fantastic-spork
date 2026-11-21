import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import scrape from '../../../../src/All-Scrapping/domains-scrapper/sites/trends-google-com/main/scrape'
import { parseTrends } from '../../../../src/All-Scrapping/domains-scrapper/sites/trends-google-com/main/parse-trends'
import type { PoliteHttp, ScrapeItem } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const dir = join(process.cwd(), 'src/All-Scrapping/domains-scrapper/sites/trends-google-com/tests/fixtures')
const us = readFileSync(join(dir, 'us.xml'), 'utf8'); const india = readFileSync(join(dir, 'in.xml'), 'utf8')
const http = (status = 200): PoliteHttp => ({ get: async (url) => ({ status, body: status === 200 ? (url.includes('geo=IN') ? india : us) : '', finalUrl: url, contentType: 'application/xml' }) })
const T = Date.parse('2026-11-21T10:00:00Z')

describe('Google Trends: Trending now', () => {
  it('reads the real feed: term, searches, time and first news story, in the order Google gives', () => {
    const rows = parseTrends(us); expect(rows).toHaveLength(10)
    expect(rows[0]).toMatchObject({ term: expect.any(String), traffic: expect.stringMatching(/^\d[\d,]*\+$/), at: expect.stringMatching(/^2026-/) }); expect(rows.every((r) => r.term.length > 0)).toBe(true)
    expect(rows.some((r) => r.newsUrl.startsWith('http'))).toBe(true)
  })
  it('gives one item for each term of the US and India (the feed links every item to itself, they must not merge), with metric, rank and country', async () => {
    const out = (await scrape(http(), 'trends-google-com', 'trends-google-com', () => T)) as ScrapeItem[]
    expect(out).toHaveLength(20); expect(new Set(out.map((i) => i.hash)).size).toBe(20)
    expect(out.filter((i) => i.tag === 'US')).toHaveLength(10); expect(out.filter((i) => i.tag === 'IN')).toHaveLength(10)
    expect(out[0]).toMatchObject({ tag: 'US', rank: 1, metric: { label: 'searches' }, siteId: 'trends-google-com', fetchedAt: '2026-11-21T10:00:00.000Z' }); expect(out[0].snippet).toContain('Searched in the US')
    expect(out.every((i) => i.url.startsWith('http') && !i.url.includes('trending/rss'))).toBe(true)
    // the same term on another day is a new item; on the same day it is the same one
    const next = (await scrape(http(), 'trends-google-com', 'trends-google-com', () => T + 86_400_000)) as ScrapeItem[]
    expect(next[0].hash).not.toBe(out[0].hash); expect(((await scrape(http(), 'trends-google-com', 'trends-google-com', () => T + 3_600_000)) as ScrapeItem[])[0].hash).toBe(out[0].hash)
  })
  it('a refused feed is blocked, not an empty success; one country failing leaves the other', async () => {
    expect(await scrape(http(429), 'trends-google-com', 'trends-google-com', () => T)).toMatchObject({ items: [], blocked: 'Google Trends answered 429.' })
    const half: PoliteHttp = { get: async (url) => (url.includes('geo=IN') ? { status: 500, body: '', finalUrl: url, contentType: '' } : { status: 200, body: us, finalUrl: url, contentType: '' }) }
    expect(((await scrape(half, 'trends-google-com', 'trends-google-com', () => T)) as ScrapeItem[]).every((i) => i.tag === 'US')).toBe(true)
  })
})
