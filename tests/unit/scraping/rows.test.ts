import { describe, expect, it } from 'vitest'
import { buildIndex, rowOn, siteOn, summarize, toggle } from '../../../src/shared/scraping'

const domains = [{ n: 1, group: 'A' }, { n: 2, group: 'A' }, { n: 3, group: 'B' }]
const sites = [{ id: 'yt', domain: 1 }, { id: 'nasa', domain: 1 }]
// youtube has three channels in domain 1 and one in domain 2; nasa one page in each of domains 1 and 3
const rows = [
  { id: 'yt-1-1', host: 'yt', domain: 1 }, { id: 'yt-1-2', host: 'yt', domain: 1 }, { id: 'yt-1-3', host: 'yt', domain: 1 }, { id: 'yt-2-1', host: 'yt', domain: 2 },
  { id: 'nasa-1-1', host: 'nasa', domain: 1 }, { id: 'nasa-3-1', host: 'nasa', domain: 3 }
]
const idx = buildIndex(domains, sites, new Map([['yt', [1, 2]], ['nasa', [1, 3]]]), rows)

describe('rows: every name with its link is controlled on its own', () => {
  it('counts rows per domain, not websites', () => {
    expect(summarize({}, idx).domains[1]).toEqual({ on: 0, total: 4 }); expect(summarize({}, idx).domains[2].total).toBe(1)
  })
  it('one row alone: the others of the same website stay off, the website counts as on', () => {
    const o = toggle({}, idx, 'r:yt-1-2', true)
    expect(rowOn(o, idx, 'yt-1-2')).toBe(true); expect(rowOn(o, idx, 'yt-1-1')).toBe(false); expect(siteOn(o, idx, 'yt')).toBe(true)
    expect(summarize(o, idx).domains[1].on).toBe(1)
  })
  it('a domain on turns its rows on, one row off inside it stays off, and switching the domain again clears the row choices', () => {
    let o = toggle({}, idx, 'd:001', true)
    expect(summarize(o, idx).domains[1].on).toBe(4); expect(summarize(o, idx).domains[2].on).toBe(0)
    o = toggle(o, idx, 'r:yt-1-1', false)
    expect(rowOn(o, idx, 'yt-1-1')).toBe(false); expect(summarize(o, idx).domains[1].on).toBe(3)
    o = toggle(o, idx, 'd:001', true)
    expect(Object.keys(o)).toEqual(['d:001'])
  })
  it('a whole website (s:) means all its rows; a row can override it; a group means every row in it', () => {
    let o = toggle({}, idx, 's:yt', true)
    expect(['yt-1-1', 'yt-2-1'].every((r) => rowOn(o, idx, r))).toBe(true); expect(rowOn(o, idx, 'nasa-1-1')).toBe(false)
    o = toggle(o, idx, 'r:yt-1-3', false); expect(rowOn(o, idx, 'yt-1-3')).toBe(false); expect(rowOn(o, idx, 'yt-1-1')).toBe(true)
    o = toggle({}, idx, 'g:01', true)
    expect(summarize(o, idx).groups[1]).toEqual({ on: 5, total: 5 })
  })
})
