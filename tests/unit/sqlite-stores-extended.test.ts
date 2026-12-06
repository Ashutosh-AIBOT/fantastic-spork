import { describe, expect, it } from 'vitest'
import { CardTypeSqliteStore } from '../../src/main/storage/card-type-sqlite-store'
import { DomainSqliteStore } from '../../src/main/storage/domain-sqlite-store'
import { CountrySqliteStore } from '../../src/main/storage/country-sqlite-store'
import { CosmosSqliteStore } from '../../src/main/storage/cosmos-sqlite-store'

describe('Extended SQLite Stores (Card Types, Domains, Countries, Cosmos)', () => {
  it('CardTypeSqliteStore seeds 33 card types and performs O(1) lookups', () => {
    const store = new CardTypeSqliteStore(':memory:', { autoSeed: true })
    const all = store.getAll()
    expect(all).toHaveLength(33)

    const start = performance.now()
    const freelance = store.getById('freelancer')
    const elapsed = performance.now() - start
    expect(elapsed).toBeLessThan(10)
    expect(freelance).toBeDefined()
    expect(freelance?.folder).toBe('freelancer')
    expect(freelance?.presets.length).toBeGreaterThan(0)

    const byFolder = store.getByFolder('domain-scraper')
    expect(byFolder).toBeDefined()
    expect(byFolder?.id).toBe('domain-scraper')
  })

  it('DomainSqliteStore seeds 101 domains and supports indexed search', () => {
    const store = new DomainSqliteStore(':memory:', { autoSeed: true })
    const all = store.getAll()
    expect(all).toHaveLength(101)

    const domain0 = store.getByNumber(0)
    expect(domain0).toBeDefined()
    expect(domain0?.group).toBe('Trending')

    const universeDomains = store.getByGroup('Universe and the Physical World')
    expect(universeDomains.length).toBeGreaterThanOrEqual(7)

    const searchResults = store.search('Astronomy')
    expect(searchResults.some((d) => d.name.includes('Astronomy'))).toBe(true)
  })

  it('CountrySqliteStore seeds 196 countries and provides instant lookups', () => {
    const store = new CountrySqliteStore(':memory:', { autoSeed: true })
    const all = store.getAll()
    expect(all).toHaveLength(196)

    const start = performance.now()
    const inData = store.getByCode('IN')
    const elapsed = performance.now() - start
    expect(elapsed).toBeLessThan(10)
    expect(inData).toBeDefined()
    expect(inData?.definition.name).toBe('India')
    expect(inData?.definition.continent).toBe('AS')
    expect(inData?.money.currency).toBe('INR')

    const asia = store.getByContinent('AS')
    expect(asia.length).toBeGreaterThan(30)
  })

  it('CosmosSqliteStore persists and retrieves cosmic and planetary telemetry', () => {
    const store = new CosmosSqliteStore(':memory:', { autoSeed: true })
    const cosmos = store.get<{ galaxies: unknown[] }>('cosmos')
    expect(cosmos).toBeDefined()
    expect(cosmos?.galaxies).toBeInstanceOf(Array)

    const facts = store.get<{ planets: Record<string, unknown> }>('planetFacts')
    expect(facts).toBeDefined()
    expect(facts?.planets.earth).toBeDefined()
  })
})
