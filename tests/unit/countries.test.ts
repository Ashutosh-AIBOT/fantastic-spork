import { describe, expect, it } from 'vitest'
import { COUNTRIES, CONTINENTS, countryByCode, flagOf } from '../../src/shared/countries'

describe('countries', () => {
  it('are the 195 sovereign countries (193 UN members + Holy See + Palestine), each once', () => {
    expect(COUNTRIES).toHaveLength(195)
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(195); expect(new Set(COUNTRIES.map((c) => c.name)).size).toBe(195)
    for (const c of COUNTRIES) { expect(c.code, c.name).toMatch(/^[A-Z]{2}$/); expect(Object.keys(CONTINENTS)).toContain(c.continent) }
  })
  it('has the per-continent counts the UN list has (plus the two observers)', () => {
    const n = (k: string): number => COUNTRIES.filter((c) => c.continent === k).length
    expect(n('AF')).toBe(54); expect(n('SA')).toBe(12); expect(n('OC')).toBe(14)
    expect(n('AS') + n('EU') + n('NA')).toBe(195 - 54 - 12 - 14)
  })
  it('finds a country by its code and gives its flag', () => {
    expect(countryByCode('IN')?.name).toBe('India'); expect(countryByCode('ZZ')).toBeUndefined(); expect(flagOf('IN')).toBe('🇮🇳')
  })
})
