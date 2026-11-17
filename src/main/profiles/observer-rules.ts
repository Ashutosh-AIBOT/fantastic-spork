import { randomUUID } from 'crypto'
import { emptyProfileApps, type Profile } from '../../shared/types'
import { canEditProfile, observerOf } from '../../shared/contracts/profiles/kind'

export const OBSERVER_NAME = 'Observer'

/** A company's read-only Observer: no email, no apps, one per company. */
export function newObserver(companyId: string, sortOrder: number): Profile {
  return {
    id: randomUUID(),
    companyId,
    displayName: OBSERVER_NAME,
    createdAt: new Date().toISOString(),
    avatarColor: '#64748b',
    googleAuthStatus: 'not-signed-in',
    sortOrder,
    muted: false,
    hiddenInSidebar: false,
    accountScope: 'observer',
    apps: emptyProfileApps(),
    customLinks: []
  }
}

/** Why this profile may not be changed or removed, or null when it may. */
export function observerLock(profile: Profile): string | null {
  return canEditProfile(profile) ? null : 'The Observer is read-only. It cannot be renamed, changed or removed.'
}

/** Why `target` may not take this scope, or null when it may. A company has exactly one Observer. */
export function scopeChangeError(profiles: readonly Profile[], target: Profile, scope: string): string | null {
  const locked = observerLock(target)
  if (locked) return locked
  if (scope !== 'observer') return null
  if (!target.companyId) return 'Only a profile inside a working space can be the Observer.'
  const existing = observerOf(profiles, target.companyId)
  if (existing && existing.id !== target.id) return 'This working space already has its Observer. A working space has exactly one.'
  return null
}
