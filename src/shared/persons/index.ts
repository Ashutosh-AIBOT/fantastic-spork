import type { PersonEntry } from '../contracts/ipc'
import { ASHUTOSH_DEFAULTS, ASHUTOSH_ID } from './ashutosh'
import { THIAGO_DEFAULTS, THIAGO_ENTRIES, THIAGO_ID } from './thiago'

export { ASHUTOSH_ID } from './ashutosh'
export { THIAGO_ID } from './thiago'

/** The people of Voids Plans that are written by hand: each is added to Voids Plans at the start. */
export const SEED_PEOPLE: ReadonlyArray<{ id: string; name: string; planetId: string; country?: string; createdAt: string }> = [
  { id: ASHUTOSH_ID, name: 'Ashutosh', planetId: 'earth', createdAt: '2026-11-21T00:00:00.000Z' },
  { id: THIAGO_ID, name: 'Thiago Barbosa Lima', planetId: 'earth', country: 'BR', createdAt: '2026-11-21T00:00:00.000Z' }
]
const DEFAULTS: Record<string, Record<string, string>> = { [ASHUTOSH_ID]: ASHUTOSH_DEFAULTS, [THIAGO_ID]: THIAGO_DEFAULTS }
const ENTRIES: Record<string, PersonEntry[]> = { [THIAGO_ID]: THIAGO_ENTRIES }
/** What is known about a person from the start (their hand-written file); what they write later is saved over it. */
export const defaultsOf = (id: string): Record<string, string> => DEFAULTS[id] ?? {}
/** The history a person starts with (targets, wishes, tries, check-ins), until they change it. */
export const seedEntriesOf = (id: string): PersonEntry[] => ENTRIES[id] ?? []
