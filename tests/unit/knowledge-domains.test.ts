import { describe, expect, it } from 'vitest'
import { KNOWLEDGE_DOMAINS, domainByNumber } from '../../src/shared/knowledge-domains'

describe('knowledge domains', () => {
  it('has the 101 domains of Domain_Sources_v2 (0 = Trending, then 1 to 100)', () => {
    expect(KNOWLEDGE_DOMAINS).toHaveLength(101)
    expect(KNOWLEDGE_DOMAINS.map((d) => d.n)).toEqual(Array.from({ length: 101 }, (_, i) => i))
    expect(new Set(KNOWLEDGE_DOMAINS.map((d) => d.name)).size).toBe(101)
  })
  it('every domain has a group and a source count', () => {
    for (const d of KNOWLEDGE_DOMAINS) { expect(d.group.length).toBeGreaterThan(0); expect(d.sources).toBeGreaterThan(0) }
  })
  it('looks a domain up by number', () => {
    expect(domainByNumber(3)?.name).toBe('Physics')
    expect(domainByNumber(null)).toBeUndefined()
    expect(domainByNumber(999)).toBeUndefined()
  })
})
