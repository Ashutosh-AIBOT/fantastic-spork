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
