import { ASHUTOSH } from './ashutosh'
import { AMARA } from './amara'
import { KWAME } from './kwame'
import { LIAM } from './liam'
import { MATEO } from './mateo'
import { THIAGO } from './thiago'
import { WEI } from './wei'
import type { VoidsPerson } from './person'
import { ashutoshClonesCards, ashutoshClonesProfiles, ASHUTOSH_CLONES_WORKSPACE, cardsOf, companiesOf, profilesOf, workspacesOf } from './structure'

export type { VoidsPerson } from './person'
export type { VoidPlansCard, VoidPlansProfile, VoidPlansWorkspace } from './structure'
export { PROFILES_PER_WORKSPACE } from './structure'
export { ASHUTOSH_ID } from './ashutosh/home'
export { THIAGO_ID } from './thiago/home'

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

/** The 7 hand-written people of Voids Plans, in this order. Hardcoded here, not stored: the app adds them at every start and never deletes them. */
export const VOIDS_PEOPLE: ReadonlyArray<VoidsPerson> = [ASHUTOSH, THIAGO, AMARA, MATEO, LIAM, WEI, KWAME]
export const VOID_PLANS_SEED_PEOPLE: ReadonlyArray<VoidsPerson> = [SYSTEM_CONTROLLED, ...VOIDS_PEOPLE]
export const personBySlug = (slug: string | null | undefined): VoidsPerson | undefined =>
  slug === SYSTEM_CONTROLLED.slug ? SYSTEM_CONTROLLED : VOIDS_PEOPLE.find((p) => p.slug === slug)
export const personById = (id: string | null | undefined): VoidsPerson | undefined =>
  id === SYSTEM_CONTROLLED_ID ? SYSTEM_CONTROLLED : VOIDS_PEOPLE.find((p) => p.id === id)

export const VOID_PLANS_WORKSPACES = [...VOIDS_PEOPLE.flatMap((p) => workspacesOf(p.slug)), ASHUTOSH_CLONES_WORKSPACE]
export const VOID_PLANS_COMPANIES = VOIDS_PEOPLE.flatMap((p) => companiesOf(p.slug))
export const VOID_PLANS_PROFILES = [...VOIDS_PEOPLE.flatMap((p) => profilesOf(p.slug, p.first)), ...ashutoshClonesProfiles(VOIDS_PEOPLE)]
export const VOID_PLANS_CARDS = [...VOIDS_PEOPLE.flatMap((p) => cardsOf(p.slug)), ...ashutoshClonesCards(VOIDS_PEOPLE)]
export { cardsOf, companiesOf, profilesOf, workspacesOf }

const ids = (list: ReadonlyArray<{ id: string }>): Set<string> => new Set(list.map((i) => i.id))
const W = ids(VOID_PLANS_WORKSPACES); const C = ids(VOID_PLANS_COMPANIES); const P = ids(VOID_PLANS_PROFILES); const K = ids(VOID_PLANS_CARDS)
export const isFixedVoidPlansWorkspace = (id: unknown): boolean => typeof id === 'string' && (W.has(id) || C.has(id))
export const isFixedVoidPlansProfile = (id: unknown): boolean => typeof id === 'string' && P.has(id)
export const isFixedVoidPlansCard = (id: unknown): boolean => typeof id === 'string' && K.has(id)
/** What an older version stored for Voids Plans before each person had their own workspaces, or for a person who was replaced; these are removed (they were only the starting items, nothing the person wrote). */
export const RETIRED_SLUGS: readonly string[] = ['yuto']
/** People an earlier version wrote by hand and that were replaced: removed from the saved people (their starting items go with the legacy rule above). */
export const RETIRED_PEOPLE: readonly string[] = ['vp-person-yuto']
export const isLegacyVoidPlansItem = (id: string): boolean => /^vp-(co|pr|card)-/.test(id) || id.startsWith('vp-mc-co-') || RETIRED_SLUGS.some((s) => id.startsWith(`vp-${s}-`) || id.startsWith(`vp-mc-${s}-`)) || /^vp-[a-z]+-(co|pr)-smartai|^vp-[a-z]+-card-smartai-/.test(id) // the SmartAI workspace and card of an earlier version

export const defaultsOf = (personId: string): Record<string, string> => personById(personId)?.defaults ?? {}
export const seedEntriesOf = (personId: string): VoidsPerson['entries'] => personById(personId)?.entries ?? []
