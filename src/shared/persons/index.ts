// The hand-written people live in src/voidsplan (one folder each). This file keeps the old import path working.
export { ASHUTOSH_ID, SYSTEM_CONTROLLED_ID, THIAGO_ID, VOIDS_PEOPLE, VOID_PLANS_SEED_PEOPLE, defaultsOf, seedEntriesOf } from '../../voidsplan'
import { VOID_PLANS_SEED_PEOPLE } from '../../voidsplan'

/** The people of Voids Plans that are written by hand: each is added to Voids Plans at the start. */
export const SEED_PEOPLE: ReadonlyArray<{ id: string; name: string; planetId: string; country?: string; createdAt: string }> = VOID_PLANS_SEED_PEOPLE.map((p) => ({ id: p.id, name: p.name, planetId: p.planetId, ...(p.country ? { country: p.country } : {}), createdAt: '2026-11-21T00:00:00.000Z' }))
