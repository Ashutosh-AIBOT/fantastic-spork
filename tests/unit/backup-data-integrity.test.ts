import { describe, expect, it } from 'vitest'
import { ALL_HARDCODED_CARDS, TOTAL_HARDCODED_CARDS, getBackupCardById } from '../../src/main/cards-data'
import { ALL_HARDCODED_PROFILES, TOTAL_HARDCODED_PROFILES, getBackupProfileById } from '../../src/main/profiles-data'
import { ALL_HARDCODED_COMPANIES, TOTAL_HARDCODED_COMPANIES, getBackupCompanyById } from '../../src/main/companies-data'
import { ALL_HARDCODED_PEOPLE } from '../../src/main/people-data'

describe('Hardcoded Backup Data Integrity', () => {
  it('preserves exactly 7,222 cards with unique IDs', () => {
    expect(TOTAL_HARDCODED_CARDS).toBe(7222)
    expect(ALL_HARDCODED_CARDS.length).toBe(7222)
    const ids = new Set(ALL_HARDCODED_CARDS.map((c) => c.id))
    expect(ids.size).toBe(7222)
    const card = getBackupCardById('proj-mwtainb4-9vl0')
    expect(card).toBeDefined()
    expect(card?.name).toBe('Ashutosh-Freelancer-card01')
  })

  it('preserves exactly 1,821 profiles with unique IDs', () => {
    expect(TOTAL_HARDCODED_PROFILES).toBe(1821)
    expect(ALL_HARDCODED_PROFILES.length).toBe(1821)
    const ids = new Set(ALL_HARDCODED_PROFILES.map((p) => p.id))
    expect(ids.size).toBe(1821)
    const sample = getBackupProfileById('vp-ashutosh-pr-content-1')
    expect(sample).toBeDefined()
    expect(sample?.companyId).toBe('vp-ashutosh-co-content')
  })

  it('preserves exactly 171 companies with unique IDs', () => {
    expect(TOTAL_HARDCODED_COMPANIES).toBe(171)
    expect(ALL_HARDCODED_COMPANIES.length).toBe(171)
    const ids = new Set(ALL_HARDCODED_COMPANIES.map((c) => c.id))
    expect(ids.size).toBe(171)
    const sample = getBackupCompanyById('vp-ashutosh-co-content')
    expect(sample).toBeDefined()
    expect(sample?.name).toBe('01 · ContentCreationWorkspace')
  })

  it('preserves all personas in people data', () => {
    expect(ALL_HARDCODED_PEOPLE.length).toBe(8)
    const ashutosh = ALL_HARDCODED_PEOPLE.find((p) => p.id === 'vp-person-ashutosh')
    expect(ashutosh).toBeDefined()
    expect(ashutosh?.name).toBe('Ashutosh')
  })

  it('links profiles to valid companies', () => {
    const companyIds = new Set(ALL_HARDCODED_COMPANIES.map((c) => c.id))
    const profilesWithCompany = ALL_HARDCODED_PROFILES.filter((p) => p.companyId)
    expect(profilesWithCompany.length).toBeGreaterThan(0)
    for (const p of profilesWithCompany) {
      expect(companyIds.has(p.companyId!)).toBe(true)
    }
  })
})
