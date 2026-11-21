import { describe, expect, it } from 'vitest'
import { BASE, SECTIONS, merge, sitesOf } from '../../../scripts/add-leader-sources.mjs'
import { research } from '../../../scripts/enrich-leaders.mjs'

const person = { name: 'Ada Lovelace', wikidata: 'Q7259', wikipedia: 'Ada Lovelace', handles: { website: 'https://ada.example.org/', youtubeChannelId: 'UC123', github: 'ada', bluesky: 'ada.bsky.social', mastodon: 'ada@mastodon.social', x: 'ada', instagram: 'ada' } }
const book = (): Parameters<typeof merge>[0] => ({ leaders: { fields: [{ key: 'f', title: 'F', about: '', people: [{ slug: 'ada-lovelace', name: 'Ada Lovelace', role: '', country: '', domain: BASE }] }], people: { 'ada-lovelace': person } }, registry: { sites: [] }, sources: { sites: {} }, hints: { sites: {} } })

describe('the websites of a researched person', () => {
  it('gives the three researched cards, each feed with its address, X and Instagram as link-only, and the news and page views', () => {
    const s = sitesOf(person, 'ada-lovelace'); const by = Object.fromEntries(s.map((x) => [x.id, x]))
    expect(by['wl-ada-lovelace-life']).toMatchObject({ status: 'pending', section: SECTIONS.life, url: 'https://www.wikidata.org/wiki/Q7259' })
    expect(by['wl-ada-lovelace-youtube']!.hint).toEqual({ feedUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC123' })
    expect(by['wl-ada-lovelace-github']!.hint).toEqual({ feedUrl: 'https://github.com/ada.atom' }); expect(by['wl-ada-lovelace-mastodon']!.hint).toEqual({ feedUrl: 'https://mastodon.social/@ada.rss' }); expect(by['wl-ada-lovelace-bluesky']!.hint).toEqual({ feedUrl: 'https://bsky.app/profile/ada.bsky.social/rss' })
    expect(by['wl-ada-lovelace-x']).toMatchObject({ status: 'tool', host: 'x.com' }); expect(String(by['wl-ada-lovelace-x']!.hint!.reason)).toContain('Not read'); expect(by['wl-ada-lovelace-instagram']!.status).toBe('tool')
    expect(by['wl-ada-lovelace-hn']).toMatchObject({ section: SECTIONS.news, host: 'hn.algolia.com' }); expect(by['wl-ada-lovelace-edits']!.section).toBe(SECTIONS.news); expect(by['wl-ada-lovelace-views']!.status).toBe('pending'); expect(by['wl-ada-lovelace-news']).toBeUndefined() // Google News forbids automated reading
    expect(by['wl-ada-lovelace-site']).toMatchObject({ host: 'ada.example.org', section: SECTIONS.social })
  })
  it('adds the websites and one link on each card once; a second run adds nothing; a person without handles still has the researched cards and the news', () => {
    const b = book(); const first = merge(b); const rows = Object.values(b.sources.sites).flat()
    expect(first.sites).toBeGreaterThan(8); expect(first.rows).toBe(first.sites); expect(rows.every((r) => new RegExp(`-${BASE}-\\d+$`).test(r.id))).toBe(true)
    expect(merge(b)).toEqual({ sites: 0, rows: 0 })
    const bare = book(); bare.leaders.people['ada-lovelace'] = { name: 'Ada', wikidata: 'Q1', wikipedia: null, handles: {} }; const ids = sitesOf(bare.leaders.people['ada-lovelace'], 'ada-lovelace').map((x) => x.id)
    expect(ids).toEqual(['wl-ada-lovelace-life', 'wl-ada-lovelace-business', 'wl-ada-lovelace-study', 'wl-ada-lovelace-hn'])
  })
})

describe('the research of one person (saved Wikidata answers, no network)', () => {
  it('resolves the human, names every item, keeps years, labels money as an estimate and never invents a person', async () => {
    const q = { entities: { Q9: { claims: { P31: [{ mainsnak: { datavalue: { value: { id: 'Q5' } } } }], P569: [{ mainsnak: { datavalue: { value: { time: '+1815-12-10T00:00:00Z' } } } }], P19: [{ mainsnak: { datavalue: { value: { id: 'Q84' } } } }],
      P69: [{ mainsnak: { datavalue: { value: { id: 'Q1' } } }, qualifiers: { P580: [{ datavalue: { value: { time: '+1830-00-00T00:00:00Z' } } }], P582: [{ datavalue: { value: { time: '+1835-00-00T00:00:00Z' } } }] } }],
      P2218: [{ mainsnak: { datavalue: { value: { amount: '+2500000000' } } }, qualifiers: { P585: [{ datavalue: { value: { time: '+2024-00-00T00:00:00Z' } } }], P2237: [{ datavalue: { value: { id: 'Q4917' } } }] } }] }, sitelinks: { enwiki: { title: 'Ada' } }, descriptions: { en: { value: 'English mathematician' } } } } }
    const get = async (url: string): Promise<unknown> => {
      if (url.includes('wbsearchentities')) return { search: [{ id: 'Q9' }] }
      if (url.includes('props=claims|descriptions')) return q
      if (url.includes('props=claims|sitelinks')) return q
      if (url.includes('props=labels')) return { entities: { Q84: { labels: { en: { value: 'London' } } }, Q1: { labels: { en: { value: 'Home school' } } }, Q4917: { labels: { en: { value: 'United States dollar' } } } } }
      return { extract: 'A mathematician.' }
    }
    const r = (await research({ name: 'Ada', role: 'mathematician', country: 'UK' }, get)) as { timeline: Array<{ year: number; title: string; source: string; note?: string }>; about: string; wikidata: string }
    expect(r.wikidata).toBe('Q9'); expect(r.about).toBe('A mathematician.'); expect(r.timeline.map((t) => [t.year, t.title])).toEqual([[1815, 'Born in London'], [1830, 'Studied at Home school (1830–1835)'], [2024, 'Net worth estimate: 2.5 billion United States dollar']])
    expect(r.timeline.every((t) => t.source.startsWith('https://www.wikidata.org/'))).toBe(true); expect(r.timeline[2]!.note).toContain('estimate')
    expect(await research({ name: 'Nobody', role: 'x', country: 'x' }, async (u) => (u.includes('wbsearchentities') ? { search: [] } : {}))).toBeNull()
  })
})
