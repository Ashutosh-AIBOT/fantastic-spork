import type { SystemUserId } from './index'

/**
 * The system users built from a data file of workspaces, profiles and cards (same pattern): each has an id prefix for its items (`sys-co-<prefix>-`, `sys-pr-<prefix>-`, `sys-ob-<prefix>-`),
 * a first "domain" number (a profile is a domain; its cards are `sys-<domain>-<section>`; the first digit is base / 1000) and the file of `resources/` that holds its tree.
 */
export interface BoardUser { id: SystemUserId; prefix: string; base: number; file: string }
export const BOARD_USERS: readonly BoardUser[] = [
  { id: 'jobs-scrapper', prefix: 'jb', base: 3000, file: 'world-jobs.json' },
  { id: 'leads-scrapper', prefix: 'ld', base: 4000, file: 'world-leads.json' },
  { id: 'trending', prefix: 'tr', base: 5000, file: 'world-trending.json' },
  { id: 'events', prefix: 'es', base: 6000, file: 'world-events.json' },
  { id: 'market', prefix: 'mk', base: 7000, file: 'world-market.json' },
  { id: 'country-news', prefix: 'cn', base: 8000, file: 'world-country-news.json' }
]
/** Whose item it is, by its id (`sys-pr-tr-5001`, `sys-5001-right-now`), or null when it belongs to none of the board users. */
export function boardUserOf(id: string): BoardUser | null {
  for (const b of BOARD_USERS) if (new RegExp(`^sys-(co|pr|ob)-${b.prefix}-`).test(id) || new RegExp(`^sys-${b.base / 1000}\\d{3}-`).test(id)) return b
  return null
}
