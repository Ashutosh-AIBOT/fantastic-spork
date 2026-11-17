// Which card the top navbar selects when a profile is picked. Observer and Global
// profiles own exactly one card, so it is selected automatically.
import { profileKind, type Profile } from '../../../../../shared/contracts/profiles'

/** The id of the card to auto-select for a picked profile, or null (Independent, no card yet). */
export function cardToSelectForProfile(
  profile: Profile,
  cards: ReadonlyArray<{ id: string; profileId?: string }>
): string | null {
  const kind = profileKind(profile)
  if (kind !== 'observer' && kind !== 'global') return null
  return cards.find((c) => c.profileId === profile.id)?.id ?? null
}
