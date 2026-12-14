import { describe, expect, it } from 'vitest'
import { ALL_HARDCODED_CARD_TYPES, TOTAL_HARDCODED_CARD_TYPES } from '../../src/main/card-types-data'
import { ALL_HARDCODED_DOMAINS, TOTAL_HARDCODED_DOMAINS } from '../../src/main/domains-data'
import { loadHardcodedCountries, TOTAL_HARDCODED_COUNTRIES } from '../../src/main/countries-data'

const ALL_HARDCODED_COUNTRIES = loadHardcodedCountries()
import { ALL_HARDCODED_COSMOS } from '../../src/main/cosmos-data'

describe('Card Types, Domains, Countries & Cosmos Backup Integrity', () => {
  it('has exactly 33 backed up card types with valid schema and presets', () => {
    expect(TOTAL_HARDCODED_CARD_TYPES).toBe(33)
    expect(ALL_HARDCODED_CARD_TYPES).toHaveLength(33)
    for (const card of ALL_HARDCODED_CARD_TYPES) {
      expect(card.id).toBeTruthy()
      expect(card.folder).toBeTruthy()
      expect(card.name).toBeTruthy()
      expect(card.icon).toBeTruthy()
      expect(Array.isArray(card.presets)).toBe(true)
    }
  })

  it('has exactly 101 backed up knowledge domains with valid groups', () => {
    expect(TOTAL_HARDCODED_DOMAINS).toBe(101)
    expect(ALL_HARDCODED_DOMAINS).toHaveLength(101)
    for (const domain of ALL_HARDCODED_DOMAINS) {
      expect(typeof domain.n).toBe('number')
      expect(domain.name).toBeTruthy()
      expect(domain.group).toBeTruthy()
      expect(typeof domain.sources).toBe('number')
    }
  })

  it('has exactly 196 backed up country and world definitions with indicators', () => {
    expect(TOTAL_HARDCODED_COUNTRIES).toBe(196)
    expect(ALL_HARDCODED_COUNTRIES).toHaveLength(196)
    const india = ALL_HARDCODED_COUNTRIES.find((c) => c.definition.code === 'IN')
    expect(india).toBeDefined()
    expect(india?.definition.name).toBe('India')
    expect(india?.definition.continent).toBe('AS')
    expect(india?.money.currency).toBe('INR')
    expect(india?.indicators.length).toBeGreaterThan(0)

    const world = ALL_HARDCODED_COUNTRIES.find((c) => c.definition.code === 'WORLD')
    expect(world).toBeDefined()
  })

  it('has valid celestial bodies and planetary facts', () => {
    expect(ALL_HARDCODED_COSMOS.cosmos).toBeDefined()
    expect(ALL_HARDCODED_COSMOS.cosmos.galaxies).toBeInstanceOf(Array)
    expect(ALL_HARDCODED_COSMOS.planetFacts).toBeDefined()
    expect(ALL_HARDCODED_COSMOS.planetFacts.planets.earth).toBeDefined()
  })
})
