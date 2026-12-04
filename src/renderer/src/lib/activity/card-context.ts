import type { ActivityPathSegment } from '../../../../shared/card-activity'
import type { CardContext } from './capture'

/** What the router knows about the current view; everything optional so any view maps to a card. */
export interface ViewState {
  specialKind: 'workspace' | 'identity' | 'planet' | 'place' | 'cosmos' | 'profile' | null
  cosmosLevel?: 'void' | 'void_instance' | 'galaxy' | 'arm' | 'system'
  placeId?: string
  /** The Void the cosmos below belongs to (useVoidUi().current: v1 = Void 01, our universe). Each Void is its own L2 card. */
  voidId?: string | null
  voidName?: string
  path?: { galaxy?: string; arm?: string; system?: string; planet?: string }
  pathNames?: { galaxy?: string; arm?: string; system?: string; planet?: string; place?: string; person?: string; company?: string; profile?: string; card?: string }
  personId?: string | null
  companyId?: string | null
  profileId?: string | null
  /** The selected card in the card view (a Profile Home or a project card). */
  selectedCardId?: string | null
  isProfileHome?: boolean
  cardType?: string
  mode?: 'earth' | 'void-plans'
}

const id = (prefix: string, v: string | null | undefined, fallback: string): string => `${prefix}:${v || fallback}`
/**
 * Ids must be unique across the whole tree, so the same name under another parent is another card:
 * anything under a Void other than Void 01 carries its Void, and a place on a planet other than Earth carries its planet.
 * Void 01 / Earth keep their short ids (existing logs stay where they are).
 */
const inVoid = (v: ViewState, raw: string): string => (v.voidId && v.voidId !== 'v1' ? raw.replace(':', `:${v.voidId}/`) : raw)
const placeId = (v: ViewState): string => {
  const planet = v.path?.planet
  return inVoid(v, planet && planet !== 'earth' ? `L7:${planet}/${v.placeId || 'place'}` : id('L7', v.placeId, 'place'))
}
/** v1 → "Void 01"; an unknown id keeps its id as the name (never invented). */
const voidNameOf = (voidId: string | null | undefined): string => { const m = /^v(\d+)$/.exec(voidId || 'v1'); return m ? `Void ${m[1]!.padStart(2, '0')}` : String(voidId) }

function baseSegments(v: ViewState, upTo: number): ActivityPathSegment[] {
  const isVoid = v.mode === 'void-plans'
  const out: ActivityPathSegment[] = [
    { level: 'L1', id: 'L1:the-void', name: 'The Void' },
    { level: 'L2', id: id('L2', v.voidId, 'v1'), name: v.voidName || voidNameOf(v.voidId) },
    { level: 'L3', id: inVoid(v, id('L3', v.path?.galaxy, isVoid ? 'galaxy' : 'milky-way')), name: v.pathNames?.galaxy || v.path?.galaxy || (isVoid ? 'Galaxy' : 'Milky Way') },
    { level: 'L4', id: inVoid(v, id('L4', v.path?.arm, isVoid ? 'arm' : 'orion-arm')), name: v.pathNames?.arm || v.path?.arm || (isVoid ? 'Spiral arm' : 'Orion Arm') },
    { level: 'L5', id: inVoid(v, id('L5', v.path?.system, isVoid ? 'system' : 'solar-system')), name: v.pathNames?.system || v.path?.system || (isVoid ? 'Star system' : 'Solar System') },
    { level: 'L6', id: inVoid(v, id('L6', v.path?.planet, isVoid ? 'planet' : 'earth')), name: v.pathNames?.planet || v.path?.planet || (isVoid ? 'Planet' : 'Earth') }
  ]
  if (upTo <= 6) return out.slice(0, upTo)
  if (upTo >= 7) out.push({ level: 'L7', id: placeId(v), name: v.pathNames?.place || v.placeId || 'Place' })
  if (upTo >= 8) out.push({ level: 'L8', id: id('L8', v.personId, 'identity'), name: v.pathNames?.person || v.personId || 'Identity' })
  if (upTo >= 9) out.push({ level: 'L9', id: id('L9', v.companyId, 'workspace'), name: v.pathNames?.company || v.companyId || 'Workspace' })
  if (upTo >= 10) out.push({ level: 'L10', id: id('L10', v.profileId, 'profile'), name: v.pathNames?.profile || v.profileId || 'Profile' })
  if (upTo >= 11 && v.selectedCardId) {
    out.push({
      level: v.isProfileHome ? 'L11' : 'L12',
      id: v.selectedCardId,
      name: v.pathNames?.card || (v.isProfileHome ? 'Profile Home' : 'Project card')
    })
  }
  return out
}

export function buildCardHierarchyPath(v: ViewState): ActivityPathSegment[] | undefined {
  switch (v.specialKind) {
    case 'cosmos': {
      const lv = v.cosmosLevel ?? 'void'
      if (lv === 'void') return baseSegments(v, 1)
      if (lv === 'void_instance') return baseSegments(v, 2)
      if (lv === 'galaxy') return baseSegments(v, 3)
      if (lv === 'arm') return baseSegments(v, 4)
      return baseSegments(v, 5)
    }
    case 'planet': return baseSegments(v, 6)
    case 'place': return baseSegments(v, 7)
    case 'identity': return baseSegments(v, 8)
    case 'workspace': return baseSegments(v, 9)
    case 'profile': return baseSegments(v, 10)
    default:
      return v.selectedCardId ? baseSegments(v, 11) : undefined
  }
}

/** Which card (and level L1–L12) the person is looking at. Views outside any card are `app`. */
export function cardContextOf(v: ViewState): CardContext {
  const path = buildCardHierarchyPath(v)
  const me = path?.[path.length - 1]
  if (!me) return { cardId: 'app', level: 'app', label: 'App' }
  // One source of truth: the card is the last segment of its own path.
  return { cardId: me.id, level: me.level, label: me.name || me.id, path, ...(v.cardType ? { cardType: v.cardType } : {}) }
}
