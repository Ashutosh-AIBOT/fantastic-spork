import { describe, it, expect } from 'vitest'
import { assertProfileCardRules, PROFILE_CARD_CAP_MESSAGE } from '../../src/main/dashboard/profile-card-cap'
import { cardToSelectForProfile } from '../../src/renderer/src/components/browser/omnibox-bar/profile-card-select'
import type { Profile } from '../../src/shared/types'

const prof = (id: string, accountScope: Profile['accountScope']) => ({ id, accountScope }) as Profile
const deps = (profiles: Profile[]) => ({
  companyOfProfile: null,
  profileOf: async (id: string) => profiles.find((p) => p.id === id)
})
const owned = [{ profileId: 'p' }]

describe('one card per Observer or Global profile', () => {
  it.each(['observer', 'global'] as const)('refuses a second new card for a %s profile', async (scope) => {
    await expect(assertProfileCardRules(deps([prof('p', scope)]), { profileId: 'p' }, true, owned)).rejects.toThrow(PROFILE_CARD_CAP_MESSAGE)
  })
  it('allows the first card', async () => {
    await expect(assertProfileCardRules(deps([prof('p', 'observer')]), { profileId: 'p' }, true, [])).resolves.toBeUndefined()
  })
  it.each(['individual', 'both'] as const)('keeps %s profiles unlimited', async (scope) => {
    await expect(assertProfileCardRules(deps([prof('p', scope)]), { profileId: 'p' }, true, owned)).resolves.toBeUndefined()
  })
  it('never blocks updates of an existing card', async () => {
    await expect(assertProfileCardRules(deps([prof('p', 'global')]), { profileId: 'p' }, false, [...owned, ...owned])).resolves.toBeUndefined()
  })
})

describe('cardToSelectForProfile', () => {
  const cards = [{ id: 'c1', profileId: 'a' }, { id: 'c2', profileId: 'b' }]
  it('returns the single card of an Observer or Global profile', () => {
    expect(cardToSelectForProfile(prof('a', 'observer'), cards)).toBe('c1')
    expect(cardToSelectForProfile(prof('b', 'global'), cards)).toBe('c2')
  })
  it('returns null for Independent or when no card exists', () => {
    expect(cardToSelectForProfile(prof('a', 'individual'), cards)).toBeNull()
    expect(cardToSelectForProfile(prof('z', 'global'), cards)).toBeNull()
  })
})
