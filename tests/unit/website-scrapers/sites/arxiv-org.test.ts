import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import scrape from '../../../../src/All-Scrapping/domains-scrapper/sites/arxiv-org/main/scrape'
import type { PoliteHttp } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const fixture = readFileSync(join(process.cwd(), 'src/All-Scrapping/domains-scrapper/sites/arxiv-org/tests/fixtures/cs-ai.xml'), 'utf8')
const http: PoliteHttp = { get: async () => ({ status: 200, body: fixture, finalUrl: '', contentType: 'application/atom+xml' }) }

describe('arxiv-org demo', () => {
  it('maps the real saved API response to the exact item shape', async () => {
    const out = await scrape(http, 'arxiv-org', 'arxiv-org-31-1', () => Date.parse('2026-11-17T10:00:00Z'))
    expect(out).toHaveLength(2)
    expect(out[0]).toEqual({
      title: 'Latent Lattice Language Models',
      url: 'https://arxiv.org/abs/2611.21608v1',
      publishedAt: '2026-11-16T18:59:38Z',
      snippet: 'Language models typically increase per-token computation through deeper or looped layers and latent reasoning steps, while richer residual connections improve information flow across layers. We instead increase computational capacity: the number of active computational states a m',
      author: 'Shivam Duggal',
      tag: 'cs.AI',
      sourceId: 'arxiv-org-31-1',
      siteId: 'arxiv-org',
      hash: '81df333378ed4893',
      fetchedAt: '2026-11-17T10:00:00.000Z'
    })
  })
  it('reads each category once, a category that answers with an error is skipped, and a refusal stops the reading', async () => {
    const asked: string[] = []
    const mixed: PoliteHttp = { get: async (u) => { asked.push(u); return u.endsWith('/cs.LG') ? { status: 404, body: '', finalUrl: '', contentType: '' } : { status: 200, body: fixture, finalUrl: '', contentType: 'application/atom+xml' } } }
    await scrape(mixed); expect(asked).toHaveLength(12); expect(asked[0]).toBe('https://rss.arxiv.org/rss/cs.AI')
    const refused: PoliteHttp = { get: async (u) => { asked.push(u); return { status: 429, body: '', finalUrl: '', contentType: '' } } }
    asked.length = 0; expect(await scrape(refused)).toEqual([]); expect(asked).toHaveLength(1)
  })
})
