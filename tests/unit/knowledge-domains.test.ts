import { describe, expect, it } from 'vitest'
import data from '../../src/shared/domains.json'
import { KNOWLEDGE_DOMAINS, domainByNumber } from '../../src/shared/knowledge-domains'
import { mergeDomains, parseIndex } from '../../scripts/gen-domains.mjs'

describe('domains.json', () => {
  it('every entry has a permanent unique id, a name, a group and a source count', () => {
    const ids = data.map((d) => d.n)
    expect(new Set(ids).size).toBe(ids.length)
    for (const d of data) {
      expect(Number.isInteger(d.n) && d.n >= 0).toBe(true)
      expect(d.name.length).toBeGreaterThan(0); expect(d.group.length).toBeGreaterThan(0)
      expect(d.sources).toBeGreaterThanOrEqual(0)
    }
  })
  it('names are unique among the shown domains', () => {
    expect(new Set(KNOWLEDGE_DOMAINS.map((d) => d.name)).size).toBe(KNOWLEDGE_DOMAINS.length)
  })
  it('keeps the ids saved cards already use (Physics is 3)', () => {
    expect(domainByNumber(3)?.name).toBe('Physics')
    expect(domainByNumber(null)).toBeUndefined()
    expect(domainByNumber(99999)).toBeUndefined()
  })
  it('a retired domain is hidden from the lists but still found by id', () => {
    expect(KNOWLEDGE_DOMAINS.every((d) => !d.removed)).toBe(true)
    expect(data.filter((d) => (d as { removed?: boolean }).removed).every((d) => domainByNumber(d.n)?.name === d.name)).toBe(true)
  })
})

describe('gen-domains merge', () => {
  const index = '## 🌌 Group A — Universe and the Physical World (Domains 1–7)\n| # | Domain | Sources |\n| 1 | Astronomy | 155 | 19 | [f](f) |\n| 3 | Physics | 160 | 32 | [f](f) |\n'
  it('parses the index tables with their group', () => {
    expect(parseIndex(index)).toEqual([{ n: 1, name: 'Astronomy', group: 'Universe and the Physical World', sources: 155 }, { n: 3, name: 'Physics', group: 'Universe and the Physical World', sources: 160 }])
  })
  it('refreshes names and counts, adds new ids, retires missing ones and never reuses an id', () => {
    const existing = [{ n: 1, name: 'Old', group: 'g', sources: 1 }, { n: 2, name: 'Gone', group: 'g', sources: 2 }]
    const out = mergeDomains(existing, parseIndex(index))
    expect(out.map((d) => d.n)).toEqual([1, 2, 3])
    expect(out[0]).toMatchObject({ n: 1, name: 'Astronomy', sources: 155 })
    expect(out[1]).toMatchObject({ n: 2, name: 'Gone', removed: true })
    expect(out[2]).toMatchObject({ n: 3, name: 'Physics' })
  })
  it('a domain that comes back loses its removed mark', () => {
    const out = mergeDomains([{ n: 1, name: 'A', group: 'g', sources: 1, removed: true }], [{ n: 1, name: 'A', group: 'g', sources: 1 }])
    expect(out[0].removed).toBeUndefined()
  })
})
