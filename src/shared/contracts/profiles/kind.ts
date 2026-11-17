import { GLOBAL_PROFILE_ID, type Profile } from './model'

/** The four kinds of profile inside a company. */
export type ProfileKind = 'observer' | 'global' | 'independent' | 'both'
export const PROFILE_KINDS: readonly ProfileKind[] = ['observer', 'global', 'independent', 'both']

/**
 * The kind of a profile. Profiles saved before kinds existed are read the old way:
 * visible in the sidebar and not marked individual means global, otherwise independent.
 */
export function profileKind(profile: Profile): ProfileKind {
  switch (profile.accountScope) {
    case 'observer': return 'observer'
    case 'global': return 'global'
    case 'individual': return 'independent'
    case 'both': return 'both'
  }
  if (profile.id === GLOBAL_PROFILE_ID || profile.isGlobalProfile === true) return 'global'
  return profile.hiddenInSidebar === true ? 'independent' : 'global'
}

/** The saved `accountScope` value for a kind (the field keeps its old name). */
export const scopeOfKind = (kind: ProfileKind): NonNullable<Profile['accountScope']> =>
  kind === 'independent' ? 'individual' : kind

/** Independent and both profiles own project cards. */
export const canOwnCards = (kind: ProfileKind): boolean => kind === 'independent' || kind === 'both'

/** Global and both profiles can be linked into cards as shared accounts. */
export const canBeLinked = (kind: ProfileKind): boolean => kind === 'global' || kind === 'both'

/** The observer has no email and can only look; everyone else signs in with an email. */
export const needsEmail = (kind: ProfileKind): boolean => kind !== 'observer'
export const isReadOnly = (kind: ProfileKind): boolean => kind === 'observer'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export interface NewProfileInput {
  kind: ProfileKind
  companyId: string
  email?: string
}

/** Every reason a new profile cannot be created, in plain words. Empty array = fine. */
export function validateNewProfile(input: NewProfileInput, existing: readonly Profile[]): string[] {
  const errors: string[] = []
  if (!PROFILE_KINDS.includes(input.kind)) return ['Choose a profile type: Global, Independent, Both or Observer.']
  if (!input.companyId) errors.push('A profile belongs to a working space.')
  const email = (input.email ?? '').trim()
  if (needsEmail(input.kind)) {
    if (!EMAIL.test(email)) errors.push('Enter the email address this profile signs in with.')
  } else if (email) {
    errors.push('The Observer has no email address.')
  }
  const inCompany = existing.filter((p) => p.companyId === input.companyId)
  if (input.kind === 'observer' && inCompany.some((p) => profileKind(p) === 'observer')) {
    errors.push('This working space already has its Observer. A working space has exactly one.')
  }
  if (needsEmail(input.kind) && email && inCompany.some((p) => p.displayName.trim().toLowerCase() === email.toLowerCase() && profileKind(p) === input.kind)) {
    errors.push(`A ${input.kind} profile for ${email} already exists in this working space.`)
  }
  return errors
}

/** The company's Observer, if it has one. */
export const observerOf = (profiles: readonly Profile[], companyId: string): Profile | undefined =>
  profiles.find((p) => p.companyId === companyId && profileKind(p) === 'observer')

/** Whether this profile may be changed through the app: the Observer is read-only. */
export const canEditProfile = (profile: Profile): boolean => !isReadOnly(profileKind(profile))
