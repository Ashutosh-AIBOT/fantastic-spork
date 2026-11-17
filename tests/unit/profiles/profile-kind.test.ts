import { describe, expect, it } from 'vitest'
import {
  GLOBAL_PROFILE_ID, canBeLinked, canEditProfile, canOwnCards, needsEmail, observerOf, profileKind, scopeOfKind, validateNewProfile, type Profile
} from '../../../src/shared/contracts/profiles'

const p = (over: Partial<Profile> = {}): Profile => ({
  id: 'p1', companyId: 'co_a', displayName: 'priya@acme.com', createdAt: '2026-01-01', avatarColor: '#000', googleAuthStatus: 'signed-in',
  apps: {} as never, ...over
})

describe('profileKind', () => {
  it('reads an explicit scope', () => {
    expect(profileKind(p({ accountScope: 'observer' }))).toBe('observer')
    expect(profileKind(p({ accountScope: 'global' }))).toBe('global')
    expect(profileKind(p({ accountScope: 'individual' }))).toBe('independent')
    expect(profileKind(p({ accountScope: 'both' }))).toBe('both')
  })
  it('reads old profiles without a scope the way the app always did', () => {
    expect(profileKind(p({ id: GLOBAL_PROFILE_ID }))).toBe('global')
    expect(profileKind(p({ isGlobalProfile: true }))).toBe('global')
    expect(profileKind(p({ hiddenInSidebar: true }))).toBe('independent')
    expect(profileKind(p({}))).toBe('global') // visible in the sidebar, not marked individual
  })
  it('an explicit scope beats the old hints', () => {
    expect(profileKind(p({ accountScope: 'individual', hiddenInSidebar: false, isGlobalProfile: true }))).toBe('independent')
  })
  it('scopeOfKind keeps the saved field names', () => {
    expect(scopeOfKind('independent')).toBe('individual')
    for (const k of ['observer', 'global', 'both'] as const) expect(scopeOfKind(k)).toBe(k)
  })
})

describe('what each kind may do', () => {
  it('independent and both own cards; global and observer do not', () => {
    expect(['observer', 'global', 'independent', 'both'].map((k) => canOwnCards(k as never))).toEqual([false, false, true, true])
  })
  it('global and both can be linked into cards', () => {
    expect(['observer', 'global', 'independent', 'both'].map((k) => canBeLinked(k as never))).toEqual([false, true, false, true])
  })
  it('only the observer has no email and is read-only', () => {
    expect(needsEmail('observer')).toBe(false)
    expect(needsEmail('global') && needsEmail('independent') && needsEmail('both')).toBe(true)
    expect(canEditProfile(p({ accountScope: 'observer' }))).toBe(false)
    expect(canEditProfile(p({ accountScope: 'individual' }))).toBe(true)
  })
})

describe('validateNewProfile', () => {
  const ok = { companyId: 'co_a', email: 'ravi@acme.com' }
  it('accepts a global, independent and both profile with an email', () => {
    for (const kind of ['global', 'independent', 'both'] as const) expect(validateNewProfile({ kind, ...ok }, [])).toEqual([])
  })
  it('needs a real-looking email for every kind except the observer', () => {
    for (const email of ['', '  ', 'nope', 'a@b', 'a b@c.com']) {
      expect(validateNewProfile({ kind: 'independent', companyId: 'co_a', email }, []).join(' ')).toContain('email')
    }
  })
  it('the observer has no email, and may not be given one', () => {
    expect(validateNewProfile({ kind: 'observer', companyId: 'co_a' }, [])).toEqual([])
    expect(validateNewProfile({ kind: 'observer', companyId: 'co_a', email: 'x@y.com' }, []).join(' ')).toContain('no email')
  })
  it('a working space has exactly one observer; another working space can have its own', () => {
    const existing = [p({ id: 'o1', accountScope: 'observer', displayName: 'Observer' })]
    expect(validateNewProfile({ kind: 'observer', companyId: 'co_a' }, existing).join(' ')).toContain('already has its Observer')
    expect(validateNewProfile({ kind: 'observer', companyId: 'co_b' }, existing)).toEqual([])
  })
  it('the same email twice as the same kind in one working space is refused; a different kind or working space is fine', () => {
    const existing = [p({ accountScope: 'global', displayName: 'Ravi@Acme.com' })]
    expect(validateNewProfile({ kind: 'global', ...ok }, existing).join(' ')).toContain('already exists')
    expect(validateNewProfile({ kind: 'independent', ...ok }, existing)).toEqual([])
    expect(validateNewProfile({ kind: 'global', companyId: 'co_b', email: ok.email }, existing)).toEqual([])
  })
  it('refuses an unknown kind and a missing working space', () => {
    expect(validateNewProfile({ kind: 'admin' as never, ...ok }, []).join(' ')).toContain('Choose a profile type')
    expect(validateNewProfile({ kind: 'global', companyId: '', email: ok.email }, []).join(' ')).toContain('working space')
  })
})

describe('observerOf', () => {
  it('finds the observer of that working space only', () => {
    const list = [p({ id: 'a', companyId: 'co_a', accountScope: 'observer' }), p({ id: 'b', companyId: 'co_b', accountScope: 'observer' }), p({ id: 'c', companyId: 'co_a' })]
    expect(observerOf(list, 'co_a')?.id).toBe('a')
    expect(observerOf(list, 'co_b')?.id).toBe('b')
    expect(observerOf(list, 'co_c')).toBeUndefined()
  })
})
