import type { CardContext } from './capture'

/** What the router knows about the current view; everything optional so any view maps to a card. */
export interface ViewState {
  specialKind: 'workspace' | 'identity' | 'planet' | 'place' | 'cosmos' | 'profile' | null
  cosmosLevel?: 'void' | 'void_instance' | 'galaxy' | 'arm' | 'system'
  placeId?: string
  path?: { galaxy?: string; arm?: string; system?: string; planet?: string }
  personId?: string | null
  companyId?: string | null
  profileId?: string | null
  /** The selected card in the card view (a Profile Home or a project card). */
  selectedCardId?: string | null
  isProfileHome?: boolean
}

const id = (prefix: string, v: string | null | undefined, fallback: string): string => `${prefix}:${v || fallback}`

/** Which card (and level L1–L12) the person is looking at. Views outside any card are `app`. */
export function cardContextOf(v: ViewState): CardContext {
  switch (v.specialKind) {
    case 'cosmos': {
      const lv = v.cosmosLevel ?? 'void'
      if (lv === 'void') return { cardId: 'L1:the-void', level: 'L1', label: 'The Void' }
      if (lv === 'void_instance') return { cardId: 'L2:void-instance', level: 'L2', label: 'Void instance' }
      if (lv === 'galaxy') return { cardId: id('L3', v.path?.galaxy, 'galaxy'), level: 'L3', label: v.path?.galaxy || 'Galaxy' }
      if (lv === 'arm') return { cardId: id('L4', v.path?.arm, 'arm'), level: 'L4', label: v.path?.arm || 'Spiral arm' }
      return { cardId: id('L5', v.path?.system, 'system'), level: 'L5', label: v.path?.system || 'Star system' }
    }
    case 'planet': return { cardId: id('L6', v.path?.planet, 'planet'), level: 'L6', label: v.path?.planet || 'Planet' }
    case 'place': return { cardId: id('L7', v.placeId, 'place'), level: 'L7', label: v.placeId || 'Place' }
    case 'identity': return { cardId: id('L8', v.personId, 'identity'), level: 'L8', label: 'Identity' }
    case 'workspace': return { cardId: id('L9', v.companyId, 'workspace'), level: 'L9', label: 'Workspace' }
    case 'profile': return { cardId: id('L10', v.profileId, 'profile'), level: 'L10', label: 'Profile' }
    default:
      if (v.selectedCardId) return v.isProfileHome ? { cardId: v.selectedCardId, level: 'L11', label: 'Profile Home' } : { cardId: v.selectedCardId, level: 'L12', label: 'Project card' }
      return { cardId: 'app', level: 'app', label: 'App' }
  }
}
