import { describe, expect, it } from 'vitest'
import { loadHardcodedCards, TOTAL_HARDCODED_CARDS, getBackupCardById } from '../../src/main/cards-data'
import { loadHardcodedProfiles, TOTAL_HARDCODED_PROFILES, getBackupProfileById } from '../../src/main/profiles-data'

const ALL_HARDCODED_CARDS = loadHardcodedCards()
const ALL_HARDCODED_PROFILES = loadHardcodedProfiles()
import { ALL_HARDCODED_COMPANIES, TOTAL_HARDCODED_COMPANIES, getBackupCompanyById } from '../../src/main/companies-data'
import { ALL_HARDCODED_PEOPLE } from '../../src/main/people-data'

/** Built-in data is the system's only (fresh start, 2026-11-28): people's own workspaces, profiles and cards live in the app's data. */
describe('Hardcoded Backup Data Integrity', () => {
  it('keeps the 7,172 system cards with unique ids, and no personal card', () => {
    expect(TOTAL_HARDCODED_CARDS).toBe(7172)
    expect(new Set(ALL_HARDCODED_CARDS.map((c) => c.id)).size).toBe(7172)
    expect(ALL_HARDCODED_CARDS.every((c) => c.id.startsWith('sys-'))).toBe(true)
    expect(getBackupCardById('proj-mwtainb4-9vl0')).toBeUndefined()
  })

  it('keeps the 1,523 system profiles with unique ids, and no personal profile or email', () => {
    expect(TOTAL_HARDCODED_PROFILES).toBe(1523)
    expect(new Set(ALL_HARDCODED_PROFILES.map((p) => p.id)).size).toBe(1523)
    expect(ALL_HARDCODED_PROFILES.every((p) => p.id.startsWith('sys-'))).toBe(true)
    expect(getBackupProfileById('vp-ashutosh-pr-content-1')).toBeUndefined()
    expect(JSON.stringify(ALL_HARDCODED_PROFILES)).not.toMatch(/@gmail\.com/)
  })

  it('keeps the 107 system companies with unique ids', () => {
    expect(TOTAL_HARDCODED_COMPANIES).toBe(107)
    expect(new Set(ALL_HARDCODED_COMPANIES.map((c) => c.id)).size).toBe(107)
    expect(ALL_HARDCODED_COMPANIES.every((c) => c.id.startsWith('sys-'))).toBe(true)
    expect(getBackupCompanyById('vp-ashutosh-co-content')).toBeUndefined()
  })

  it('people: only Ashutosh', () => {
    expect(ALL_HARDCODED_PEOPLE.map((p) => p.id)).toEqual(['vp-person-ashutosh'])
  })

  it('links profiles to valid companies', () => {
    const companyIds = new Set(ALL_HARDCODED_COMPANIES.map((c) => c.id))
    const profilesWithCompany = ALL_HARDCODED_PROFILES.filter((p) => p.companyId)
    expect(profilesWithCompany.length).toBeGreaterThan(0)
    for (const p of profilesWithCompany) expect(companyIds.has(p.companyId!)).toBe(true)
  })
})
