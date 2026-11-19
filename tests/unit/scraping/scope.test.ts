import { describe, expect, it } from 'vitest'
import { buildIndex, siteOn, summarize, toggle, tri } from '../../../src/shared/scraping'
import { DOMAINS } from '../../../src/All-Scrapping/catalog.generated'
import { registry } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const index = buildIndex(DOMAINS, registry.sites)
const sitesIn = (d: number): string[] => [...index.domainOfSite].filter(([, n]) => n === d).map(([id]) => id)
const physics = DOMAINS.find((d) => d.name === 'Physics')!
const group = index.groupOfDomain.get(physics.n)!
const allOn = (o: Record<string, 'on' | 'off'>): number => [...index.domainOfSite.keys()].filter((id) => siteOn(o, index, id)).length

describe('scraping scope', () => {
  it('counts the registry: 100 domains, 12 groups, every site in one domain', () => {
    expect(index.totals.size).toBe(100)
    expect(new Set(index.groupOfDomain.values()).size).toBe(12)
    expect([...index.totals.values()].reduce((a, b) => a + b, 0)).toBe(index.domainOfSite.size)
  })
  it('starts with everything off', () => { expect(allOn({})).toBe(0); expect(summarize({}, index).groups[group].on).toBe(0) })
  it('a group on switches every website of every domain in it on, and stores one choice', () => {
    const o = toggle({}, index, `g:${String(group).padStart(2, '0')}`, true)
    expect(Object.keys(o)).toHaveLength(1)
    const s = summarize(o, index)
    expect(s.groups[group].on).toBe(s.groups[group].total)
    expect(tri(s.domains[physics.n])).toBe('all')
    expect(allOn(o)).toBe(s.groups[group].total)
  })
  it('one website off inside an on domain makes it "some" and the group "some"', () => {
    const [first] = sitesIn(physics.n)
    let o = toggle({}, index, `d:${String(physics.n).padStart(3, '0')}`, true)
    o = toggle(o, index, `s:${first}`, false)
    expect(o[`s:${first}`]).toBe('off')
    const s = summarize(o, index)
    expect(s.domains[physics.n].on).toBe(s.domains[physics.n].total - 1)
    expect(tri(s.domains[physics.n])).toBe('some')
    expect(siteOn(o, index, first)).toBe(false)
  })
  it('one website on in an off domain works alone', () => {
    const [first] = sitesIn(physics.n)
    const o = toggle({}, index, `s:${first}`, true)
    expect(siteOn(o, index, first)).toBe(true)
    expect(summarize(o, index).domains[physics.n].on).toBe(1)
    expect(allOn(o)).toBe(1)
  })
  it('switching a domain on clears the choices below it', () => {
    const ids = sitesIn(physics.n).slice(0, 3)
    let o = {}
    for (const id of ids) o = toggle(o, index, `s:${id}`, true)
    expect(Object.keys(o)).toHaveLength(3)
    o = toggle(o, index, `d:${String(physics.n).padStart(3, '0')}`, true)
    expect(Object.keys(o)).toEqual([`d:${String(physics.n).padStart(3, '0')}`])
  })
  it('a choice that changes nothing is not stored', () => {
    expect(toggle({}, index, 'd:001', false)).toEqual({})
    const [first] = sitesIn(physics.n)
    const o = toggle(toggle({}, index, `d:${String(physics.n).padStart(3, '0')}`, true), index, `s:${first}`, true)
    expect(Object.keys(o)).toHaveLength(1)
  })
  it('parent counts equal the sum of their sites for any mix of choices', () => {
    let o = toggle({}, index, 'g:01', true)
    o = toggle(o, index, 'd:002', false)
    o = toggle(o, index, `s:${sitesIn(2)[0]}`, true)
    o = toggle(o, index, `s:${sitesIn(5)[0]}`, false)
    o = toggle(o, index, `s:${sitesIn(40)[0]}`, true)
    const s = summarize(o, index)
    expect(allOn(o)).toBe(Object.values(s.domains).reduce((a, c) => a + c.on, 0))
    expect(Object.values(s.groups).reduce((a, c) => a + c.on, 0)).toBe(allOn(o))
    for (const [d, c] of Object.entries(s.domains)) expect(c.on).toBe(sitesIn(Number(d)).filter((id) => siteOn(o, index, id)).length)
  })
  it('does not change its input', () => {
    const o = Object.freeze({ 'g:01': 'on' as const })
    expect(() => toggle(o, index, 'd:001', false)).not.toThrow()
    expect(o).toEqual({ 'g:01': 'on' })
  })
})
