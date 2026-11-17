// Card creation rules tied to a card's profile: the working-space wall and the
// one-card cap for Observer and Global profiles. Used by MonitorStore.upsertProject.
import { profileKind, type Profile } from '../../shared/contracts/profiles'

export const PROFILE_CARD_CAP_MESSAGE =
  'This profile already has its card. An Observer or Global profile has one card.'

export interface ProfileCardRuleDeps {
  companyOfProfile: ((profileId: string) => Promise<string | undefined>) | null
  profileOf: ((profileId: string) => Promise<Profile | undefined>) | null
}

/** True when a profile of this kind may own only one card. */
export function isSingleCardProfile(profile: Pick<Profile, 'accountScope' | 'id' | 'isGlobalProfile' | 'hiddenInSidebar'>): boolean {
  const kind = profileKind(profile as Profile)
  return kind === 'observer' || kind === 'global'
}

/**
 * Throws when the card breaks a profile rule. Cards that already exist are never
 * blocked: the cap applies only when `isNew` is true.
 */
export async function assertProfileCardRules(
  deps: ProfileCardRuleDeps,
  card: { profileId?: string; companyId?: string },
  isNew: boolean,
  existingCards: ReadonlyArray<{ profileId?: string }>
): Promise<void> {
  if (!card.profileId) return
  if (deps.companyOfProfile && card.companyId) {
    const profileCompany = await deps.companyOfProfile(card.profileId)
    if (profileCompany && profileCompany !== card.companyId) {
      throw new Error('A card can only use profiles of its own working space.')
    }
  }
  if (!isNew || !deps.profileOf) return
  const profile = await deps.profileOf(card.profileId)
  if (profile && isSingleCardProfile(profile) && existingCards.some((c) => c.profileId === card.profileId)) {
    throw new Error(PROFILE_CARD_CAP_MESSAGE)
  }
}
