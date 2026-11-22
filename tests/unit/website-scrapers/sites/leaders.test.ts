import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { leaderLoader, parseLeaderSite, type LeaderPerson, type LeadersFile } from '../../../../src/All-Scrapping/shared-leader-readers'
import facts from '../../../../src/All-Scrapping/shared-leader-readers/leader-facts'
import views from '../../../../src/All-Scrapping/shared-leader-readers/leader-views'
import hn from '../../../../src/All-Scrapping/shared-leader-readers/leader-hn'
import type { PoliteHttp, ScrapeItem } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const elon = JSON.parse(readFileSync(join(process.cwd(), 'scripts/data/leaders/trending-leaders/elon-musk.json'), 'utf8'))
const data: LeadersFile = { fields: [], people: { 'elon-musk': elon } }
const T = Date.parse('2026-11-22T10:00:00Z'); const noHttp = {} as PoliteHttp
const run = async (id: string): Promise<ScrapeItem[]> => (await facts(noHttp, id, id, () => T, data)) as ScrapeItem[]

describe('leader sites', () => {
  it('knows which websites it reads and gives each its reader', () => {
    expect(parseLeaderSite('wl-elon-musk-life')).toMatchObject({ slug: 'elon-musk', kind: 'life', prefix: 'wl' }); expect(parseLeaderSite('wl-elon-musk-edits')).toBeNull(); expect(parseLeaderSite('wl-elon-musk-news')).toBeNull(); expect(parseLeaderSite('bbc-co-uk')).toBeNull()
    expect(leaderLoader('wl-elon-musk-study')).toBeTypeOf('function'); expect(leaderLoader('wl-elon-musk-views')).toBeTypeOf('function'); expect(leaderLoader('wl-elon-musk-hn')).toBeTypeOf('function'); expect(leaderLoader('arxiv-org')).toBeUndefined()
  })
  it('the life card has the about text, the born entry and the dated money estimates, each with its source', async () => {
    const items = await run('wl-elon-musk-life')
    expect(items[0]).toMatchObject({ title: 'About Elon Musk', tag: 'About', url: expect.stringContaining('wikipedia.org') })
    expect(items.find((i) => i.metric?.value === '1971')).toMatchObject({ title: 'Born in Pretoria', tag: 'Life', url: expect.stringContaining('wikidata.org') })
    for (const i of items) { expect(i.url).toMatch(/^https:\/\//); expect(i.siteId).toBe('wl-elon-musk-life') }
    const money = items.filter((i) => i.tag === 'Money (estimate)'); for (const m of money) expect(m.snippet).toContain('estimate')
    expect(new Set(items.map((i) => i.hash)).size).toBe(items.length) // no item twice
  })
  it('the business and study cards show only their own kinds, and no private data is read', async () => {
    const business = await run('wl-elon-musk-business'); const study = await run('wl-elon-musk-study')
    expect(business.length).toBeGreaterThan(0); expect(business.every((i) => i.tag === 'Business')).toBe(true)
    expect(study.some((i) => i.title.startsWith('Studied at University of Pennsylvania'))).toBe(true); expect(study.every((i) => i.tag === 'Studies')).toBe(true)
    expect(JSON.stringify(elon)).not.toMatch(/address|phone|email|children/i)
  })
  it('an unknown person or a wrong kind gives nothing', async () => { expect(await run('wl-nobody-life')).toEqual([]); expect(await run('wl-elon-musk-news')).toEqual([]) })
  it('the page views reader maps the real Wikimedia answer: one item for each day, newest first, with the views', async () => {
    const body = readFileSync(join(process.cwd(), 'src/All-Scrapping/shared-leader-readers/tests/fixtures/elon-musk-views.json'), 'utf8'); const asked: string[] = []
    const http: PoliteHttp = { get: async (u) => { asked.push(u); return { status: 200, body, finalUrl: u, contentType: 'application/json' } } }
    const out = (await views(http, 'wl-elon-musk-views', 'wl-elon-musk-views', () => T, data)) as ScrapeItem[]
    expect(asked[0]).toContain('/per-article/en.wikipedia/all-access/user/Elon_Musk/daily/20261114/20261121'); expect(out.length).toBeGreaterThanOrEqual(7)
    expect(out[0]).toMatchObject({ rank: 1, tag: 'Popularity', metric: { label: 'page views' }, publishedAt: '2026-11-20T00:00:00Z' }); expect(out[0]!.publishedAt! > out[1]!.publishedAt!).toBe(true)
  })
  it('a refusal is reported as blocked, an error gives nothing', async () => {
    const answer = (status: number): PoliteHttp => ({ get: async (u) => ({ status, body: '', finalUrl: u, contentType: '' }) })
    expect(await views(answer(429), 'wl-elon-musk-views', 'x', () => T, data)).toMatchObject({ blocked: expect.stringContaining('429') }); expect(await views(answer(500), 'wl-elon-musk-views', 'x', () => T, data)).toEqual([])
  })
  const fx = (n: string): string => readFileSync(join(process.cwd(), 'src/All-Scrapping/shared-leader-readers/tests/fixtures', n), 'utf8')
  const answer = (body: string, status = 200): PoliteHttp => ({ get: async (u) => ({ status, body, finalUrl: u, contentType: 'application/json' }) })
  it('the Hacker News reader maps the real Algolia answer: the story, its points and comments, and a link to the story or its discussion', async () => {
    const out = (await hn(answer(fx('elon-musk-hn.json')), 'wl-elon-musk-hn', 'x', () => T, data)) as ScrapeItem[]
    expect(out.length).toBeGreaterThan(5); expect(out[0]).toMatchObject({ tag: 'Hacker News', metric: { label: 'points' } }); expect(out.every((i) => /^https?:\/\//.test(i.url))).toBe(true); expect(new Set(out.map((i) => i.hash)).size).toBe(out.length)
    expect(await hn(answer('', 500), 'wl-elon-musk-hn', 'x', () => T, data)).toEqual([]); expect(await hn(answer('{"hits":[]}'), 'wl-nobody-hn', 'x', () => T, data)).toEqual([])
  })
  it('the company cards (wc-) show their own kinds: overview, funding and growth, team; the rounds link their source and say to check it', async () => {
    const acme: LeaderPerson = { name: 'Acme', role: 'Rockets', country: 'USA', wikidata: 'Q1', wikipedia: 'Acme', about: 'Makes rockets.', aboutSource: 'https://en.wikipedia.org/wiki/Acme', handles: {}, facts: [{ kind: 'team', title: 'Founder: Ada', source: 'https://www.wikidata.org/wiki/Q1' }],
      timeline: [{ year: 2002, kind: 'overview', title: 'Founded in Texas', source: 'https://www.wikidata.org/wiki/Q1' }, { year: 2015, kind: 'funding', title: 'Series A: $1 billion', source: 'https://en.wikipedia.org/wiki/Acme', note: 'Curated from public reporting; check the source.' }, { year: 2016, kind: 'growth', title: 'Employees: 5,000', source: 'https://www.wikidata.org/wiki/Q1' }, { year: 2002, kind: 'team', title: 'Chief executive: Ada (from 2002)', source: 'https://www.wikidata.org/wiki/Q1' }] }
    const cdata: LeadersFile = { fields: [], people: { acme } }; const go = async (id: string): Promise<ScrapeItem[]> => (await facts(noHttp, id, id, () => T, cdata)) as ScrapeItem[]
    expect((await go('wc-acme-overview')).map((i) => [i.tag, i.title])).toEqual([['About', 'About Acme'], ['Overview', 'Founded in Texas']])
    const funding = await go('wc-acme-funding'); expect(funding.map((i) => [i.metric?.value, i.tag])).toEqual([['2015', 'Funding'], ['2016', 'Growth (estimate)']]); expect(funding[0]!.snippet).toContain('check the source')
    expect((await go('wc-acme-team')).map((i) => i.title)).toEqual(['Chief executive: Ada (from 2002)', 'Founder: Ada']); expect(parseLeaderSite('wc-acme-funding')).toMatchObject({ prefix: 'wc', slug: 'acme', kind: 'funding' })
  })
})
