import { describe, expect, it } from 'vitest'
import { BASE, SECTIONS, merge, sitesOf } from '../../../scripts/add-company-sources.mjs'
import { renderCompanies } from '../../../scripts/gen-all-scrapping.mjs'
import { COMPANY_DOMAINS } from '../../../scripts/data/world-companies.mjs'
import rounds from '../../../scripts/data/company-rounds.json'

const co = { name: 'Acme Rockets', wikidata: 'Q42', wikipedia: 'Acme Rockets', handles: { website: 'https://acme.example.com/', github: 'acme', x: 'acme', youtubeChannelId: 'UC1' } }
const book = (): Parameters<typeof merge>[0] => ({ companies: { fields: [{ key: 'space', title: 'Space', about: '', people: [{ slug: 'acme-rockets', name: 'Acme Rockets', role: '', country: '', domain: BASE }] }], people: { 'acme-rockets': co } }, registry: { sites: [] }, sources: { sites: {} }, hints: { sites: {} } })

describe('the websites of a researched company', () => {
  it('has the three researched cards, the website, the code feed, links only for X and YouTube, and the news cards', () => {
    const by = Object.fromEntries(sitesOf(co, 'acme-rockets').map((x) => [x.id, x]))
    expect(by['wc-acme-rockets-overview']).toMatchObject({ section: SECTIONS.overview, status: 'pending', url: 'https://www.wikidata.org/wiki/Q42' }); expect(by['wc-acme-rockets-funding']!.section).toBe(SECTIONS.funding); expect(by['wc-acme-rockets-team']!.section).toBe(SECTIONS.team)
    expect(by['wc-acme-rockets-site']).toMatchObject({ host: 'acme.example.com', section: SECTIONS.social }); expect(by['wc-acme-rockets-github']!.hint).toEqual({ feedUrl: 'https://github.com/acme.atom' })
    expect(by['wc-acme-rockets-x']).toMatchObject({ status: 'tool', host: 'x.com' }); expect(by['wc-acme-rockets-youtube']).toMatchObject({ status: 'tool', host: 'youtube.com' })
    expect(by['wc-acme-rockets-hn']!.section).toBe(SECTIONS.news); expect(by['wc-acme-rockets-views']!.section).toBe(SECTIONS.news)
  })
  it('is added once with stable ids, and a second run adds nothing', () => {
    const b = book(); const first = merge(b); const rows = Object.values(b.sources.sites).flat()
    expect(first.sites).toBe(first.rows); expect(rows.every((r) => new RegExp(`-${BASE}-[1-5]$`).test(r.id))).toBe(true); expect(rows.find((r) => r.id.startsWith('wc-acme-rockets-overview'))!.id).toBe(`wc-acme-rockets-overview-${BASE}-1`); expect(merge(b)).toEqual({ sites: 0, rows: 0 })
  })
})

describe('the world companies folders and the curated rounds', () => {
  it('has a folder for each industry and company with an AGENTS.md, a company.json and no duplicate in an industry', () => {
    const files = renderCompanies(COMPANY_DOMAINS); const names = Object.keys(files)
    expect(names.filter((f) => f.endsWith('/domain.json'))).toHaveLength(COMPANY_DOMAINS.length)
    const companyDirs = names.filter((f) => f.endsWith('/company.json')); expect(companyDirs.length).toBeGreaterThan(150)
    for (const f of companyDirs) expect(files[f.replace('company.json', 'AGENTS.md')]).toContain('**Purpose:**')
    expect(JSON.parse(files['src/All-Scrapping/worldcompanies/space-and-aerospace/spacex/company.json']!)).toMatchObject({ name: 'SpaceX', country: 'USA', stage: 'Late-stage', domain: 'space-and-aerospace' })
    for (const d of COMPANY_DOMAINS) { const slugs = names.filter((f) => f.startsWith(`src/All-Scrapping/worldcompanies/${d.key}/`) && f.endsWith('/company.json')); expect(new Set(slugs).size).toBe(slugs.length) }
  })
  it('every curated round has a year, a name, a detail and an https source, and a company is in the data', () => {
    const slugs = new Set(Object.keys(files()))
    for (const [slug, list] of Object.entries(rounds.companies as Record<string, Array<{ year: number; round: string; detail: string; source: string }>>)) { expect(slugs.has(slug), slug).toBe(true); for (const r of list) { expect(r.year).toBeGreaterThan(1990); expect(r.year).toBeLessThanOrEqual(2026); expect(r.round && r.detail).toBeTruthy(); expect(r.source).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//) } }
    expect(rounds.note).toContain('check the source')
  })
})
function files(): Record<string, true> { const out: Record<string, true> = {}; for (const f of Object.keys(renderCompanies(COMPANY_DOMAINS))) { const m = /\/([^/]+)\/company\.json$/.exec(f); if (m) out[m[1]!] = true } return out }
