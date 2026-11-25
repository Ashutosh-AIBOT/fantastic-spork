/** The Profile Home card of a person is special: it opens from the person's Home and is never listed in Working Space (unless it is the card that is open). */
export const isProfileHomeCard = (p: { cardType?: string | null }): boolean => p.cardType === 'smart_ai'
export const profileHomeCardId = (slug: string): string => `vp-${slug}-card-profilehome`
export const profileHomeIdForProfile = (profileId: string): string => `profile-home-${profileId}`
/** Is a card shown in a Working Space list? Every card, except a Profile Home card that is not the open one. */
export const shownInWorkingSpace = (p: { id: string; cardType?: string | null }, openId?: string | null): boolean => !isProfileHomeCard(p) || p.id === openId
export const isProfileHomeId = (id: string | null | undefined): boolean =>
  typeof id === 'string' && (/^vp-[a-z]+-card-profilehome$/.test(id) || /^profile-home-.+$/.test(id))
/** Extracts the person slug from a card ID (e.g. `vp-ashutosh-card-profilehome` -> `ashutosh`), or null if not a Voids Plans card. */
export const slugOfCard = (cardId: string | null | undefined): string | null => (typeof cardId === 'string' ? (/^vp-([a-z]+)-card-/.exec(cardId)?.[1] ?? null) : null)

