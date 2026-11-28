import { ASHUTOSH } from './ashutosh'
import type { VoidsPerson } from './person'
import { cardsOf, companiesOf, homeCardsOf, homeProfilesOf, homeWorkspacesOf, profilesOf, workspacesOf } from './structure'

export type { VoidsPerson } from './person'
export type { VoidPlansCard, VoidPlansProfile, VoidPlansWorkspace } from './structure'
export { PROFILES_PER_WORKSPACE } from './structure'
export { ASHUTOSH_ID } from './ashutosh/home'

export const SYSTEM_CONTROLLED_ID = 'vp-person-system-controlled'
export const SYSTEM_CONTROLLED: VoidsPerson = {
  slug: 'system',
  id: SYSTEM_CONTROLLED_ID,
  name: 'System-Controlled',
  first: 'System-Controlled',
  planetId: 'earth',
  defaults: {},
  entries: []
}

/** The people of Voids Plans: only Ashutosh (the owner chose a fresh start on 2026-11-28). Hardcoded here, not stored: the app adds him at every start and never deletes him. */
export const VOIDS_PEOPLE: ReadonlyArray<VoidsPerson> = [ASHUTOSH]
export const VOID_PLANS_SEED_PEOPLE: ReadonlyArray<VoidsPerson> = VOIDS_PEOPLE // one identity only (the owner removed System-Controlled on 2026-11-28)
export const personBySlug = (slug: string | null | undefined): VoidsPerson | undefined =>
  slug === SYSTEM_CONTROLLED.slug ? SYSTEM_CONTROLLED : VOIDS_PEOPLE.find((p) => p.slug === slug)
export const personById = (id: string | null | undefined): VoidsPerson | undefined =>
  id === SYSTEM_CONTROLLED_ID ? SYSTEM_CONTROLLED : VOIDS_PEOPLE.find((p) => p.id === id)

/** Each person starts empty: only what their Profile Home card needs (one workspace, one profile, the card). Everything else the person adds. */
export const VOID_PLANS_WORKSPACES = VOIDS_PEOPLE.flatMap((p) => homeWorkspacesOf(p.slug))
export const VOID_PLANS_COMPANIES: Array<{ id: string; name: string }> = []
export const VOID_PLANS_PROFILES = VOIDS_PEOPLE.flatMap((p) => homeProfilesOf(p.slug, p.first))
export const VOID_PLANS_CARDS = VOIDS_PEOPLE.flatMap((p) => homeCardsOf(p.slug))
export { cardsOf, companiesOf, profilesOf, workspacesOf }

const ids = (list: ReadonlyArray<{ id: string }>): Set<string> => new Set(list.map((i) => i.id))
const W = ids(VOID_PLANS_WORKSPACES); const C = ids(VOID_PLANS_COMPANIES); const P = ids(VOID_PLANS_PROFILES); const K = ids(VOID_PLANS_CARDS)
export const isFixedVoidPlansWorkspace = (id: unknown): boolean => typeof id === 'string' && (W.has(id) || C.has(id))
export const isFixedVoidPlansProfile = (id: unknown): boolean => typeof id === 'string' && P.has(id)
export const isFixedVoidPlansCard = (id: unknown): boolean => typeof id === 'string' && K.has(id)
/** What an older version stored for Voids Plans before each person had their own workspaces, or for a person who was replaced; these are removed (they were only the starting items, nothing the person wrote). */
export const RETIRED_SLUGS: readonly string[] = ['yuto', 'thiago', 'amara', 'mateo', 'liam', 'wei', 'kwame']
/** People an earlier version wrote by hand and that were replaced: removed from the saved people (their starting items go with the legacy rule above). */
export const RETIRED_PEOPLE: readonly string[] = [...RETIRED_SLUGS.map((s) => `vp-person-${s}`), SYSTEM_CONTROLLED_ID]
export const isLegacyVoidPlansItem = (id: string): boolean => /^vp-(co|pr|card)-/.test(id) || id.startsWith('vp-mc-') || id.startsWith('vp-system-') || /^profile-home-vp-system-/.test(id) || RETIRED_SLUGS.some((s) => id.startsWith(`vp-${s}-`) || id.startsWith(`vp-mc-${s}-`)) || /^vp-[a-z]+-(co|pr)-smartai|^vp-[a-z]+-card-smartai-/.test(id) // the SmartAI workspace and card of an earlier version

export const defaultsOf = (personId: string): Record<string, string> => personById(personId)?.defaults ?? {}
export const seedEntriesOf = (personId: string): VoidsPerson['entries'] => personById(personId)?.entries ?? []
