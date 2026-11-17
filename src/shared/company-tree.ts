import { profileKind, type Profile } from './contracts/profiles'
import { CARD_TYPES } from './card-types'
import type { ProjectCardType } from './dashboard-contract'

export interface CardSection<T> { typeId: ProjectCardType; label: string; items: T[] }

/** Cards in sections by card type, in the order of the card types. A card without a type is a freelancer card. Empty sections are left out. */
export function groupCardsByType<T extends { cardType?: ProjectCardType }>(items: readonly T[]): Array<CardSection<T>> {
  const out: Array<CardSection<T>> = []
  for (const t of CARD_TYPES) {
    const inType = items.filter((x) => (x.cardType ?? 'freelance') === t.id)
    if (inType.length > 0) out.push({ typeId: t.id, label: t.label, items: inType })
  }
  return out
}

export interface ProfileSection<T> { kind: 'observer' | 'global' | 'independent'; label: string; items: T[] }

const KIND_LABEL = { observer: 'Observer', global: 'Global Profiles', independent: 'Independent Profiles' } as const

/**
 * Profiles in sections: Observer (one per company), Global, Independent, in that order. A profile of both kinds is in both
 * sections. An Observer with no company is an old leftover and is not shown. All three sections are always returned, even when empty, so the dropdown always shows where a profile would go.
 */
export function groupProfilesByKind<T extends Pick<Profile, 'accountScope' | 'companyId' | 'hiddenInSidebar' | 'isGlobalProfile' | 'id'>>(items: readonly T[]): Array<ProfileSection<T>> {
  const kinds = (p: T): Array<'observer' | 'global' | 'independent'> => {
    const k = profileKind(p as unknown as Profile)
    if (k === 'both') return ['global', 'independent']
    return k === 'observer' && !p.companyId ? [] : [k]
  }
  return (['observer', 'global', 'independent'] as const)
    .map((kind) => ({ kind, label: KIND_LABEL[kind], items: items.filter((p) => kinds(p).includes(kind)) }))
}
