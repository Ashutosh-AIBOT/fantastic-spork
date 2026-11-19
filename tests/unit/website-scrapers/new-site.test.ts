import { describe, expect, it } from 'vitest'
import { markCustom, renderSite, renderTest } from '../../../scripts/new-site.mjs'
import { readerNeed, type RunRecord } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const site = { id: 'x-org', name: 'X Org', host: 'x.org' }
const run = (o: Partial<RunRecord>): RunRecord => ({ at: 1, outcome: 'ok', rung: 'feed', items: 5, newItems: 1, durationMs: 1, ...o })

describe('new-site generator', () => {
  it('makes a feed reader with every file of a site folder, pinned to the address', () => {
    const f = renderSite(site, { mode: 'feed', url: 'https://x.org/feed', fixtureName: 'feed.xml' })
    expect(Object.keys(f).sort()).toEqual(['AGENTS.md', 'main/AGENTS.md', 'main/scrape.ts', 'site.json', 'tests/AGENTS.md', 'tests/fixtures/AGENTS.md'])
    expect(f['main/scrape.ts']).toContain("const ADDRESS = 'https://x.org/feed'"); expect(f['main/scrape.ts']).toContain('parseFeed')
    expect(JSON.parse(f['site.json'])).toMatchObject({ id: 'x-org', status: 'custom', method: 'feed' })
    expect(f['AGENTS.md']).toMatch(/\*\*Purpose:\*\*[\s\S]*\*\*Rules:\*\*[\s\S]*\*\*Test:\*\*/)
  })
  it('makes a listing reader that reads headline links, and refuses a bad address or mode', () => {
    expect(renderSite(site, { mode: 'listing', url: 'https://x.org/news', fixtureName: 'page.html' })['main/scrape.ts']).toContain('headlineLinks')
    expect(() => renderSite(site, { mode: 'feed', url: 'ftp://x', fixtureName: 'f' })).toThrow(/http/)
    expect(() => renderSite(site, { mode: 'api', url: 'https://x.org', fixtureName: 'f' })).toThrow(/--feed/)
    expect(renderTest(site, 'feed.xml', 'https://x.org/feed')).toContain('reports a refusal as blocked')
  })
  it('marks a site custom, and refuses unknown, blocked or already custom sites', () => {
    const reg = (status: string) => JSON.stringify({ sites: [{ id: 'x-org', status }] })
    expect(JSON.parse(markCustom(reg('pending'), 'x-org')).sites[0].status).toBe('custom')
    expect(() => markCustom(reg('pending'), 'nope')).toThrow(/not in the registry/)
    expect(() => markCustom(reg('blocked'), 'x-org')).toThrow(/never worked around/)
    expect(() => markCustom(reg('custom'), 'x-org')).toThrow(/already/)
  })
})

describe('which websites need a reader of their own', () => {
  it('needs evidence: fewer than two runs says nothing', () => { expect(readerNeed([run({ rung: 'listing' })])).toBeNull() })
  it('two reads through the headline fallback = no feed; a feed read = fine', () => {
    expect(readerNeed([run({ rung: 'listing' }), run({ rung: 'listing' })])?.need).toBe('no-feed')
    expect(readerNeed([run({}), run({ rung: 'listing' })])).toBeNull()
  })
  it('three runs finding nothing = not working', () => { expect(readerNeed([run({ outcome: 'empty' }), run({ outcome: 'error' }), run({ outcome: 'empty' })])?.need).toBe('broken') })
  it('a site that refuses is never listed', () => {
    expect(readerNeed([run({ outcome: 'blocked', rung: null }), run({ outcome: 'empty' }), run({ outcome: 'empty' })])).toBeNull()
  })
})
