import type { PersonEntry } from '../shared/contracts/ipc'

/** One hand-written person of Voids Plans. Everything about them lives in their own folder: this file's shape is what every folder exports. */
export interface VoidsPerson {
  /** Short lowercase word used inside ids (`vp-<slug>-...`). */
  slug: string
  id: string
  name: string
  /** First name, used in profile names. */
  first: string
  planetId: string
  country?: string
  /** What is known from the start (the Home answers); what the person writes later is saved over it. */
  defaults: Record<string, string>
  entries: PersonEntry[]
}
