import { ASHUTOSH_DEFAULTS, ASHUTOSH_ID } from './ashutosh'

export { ASHUTOSH_ID } from './ashutosh'
const DEFAULTS: Record<string, Record<string, string>> = { [ASHUTOSH_ID]: ASHUTOSH_DEFAULTS }
/** What is known about a person from the start (their hand-written file); what they write later is saved over it. */
export const defaultsOf = (id: string): Record<string, string> => DEFAULTS[id] ?? {}
