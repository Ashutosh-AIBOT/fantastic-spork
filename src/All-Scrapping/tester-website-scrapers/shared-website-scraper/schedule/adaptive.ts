import type { SiteState } from '../state/site-state'

export const MAX_TIMES = 6
const DAY = 86_400_000

/**
 * The reading rate a site earns (only where the owner has no rule of their own): it starts at 1 a day, goes up one (to 6) when 7 or more of its last 10 reads found something new,
 * and down one when none of the last 5 did (each step starts a new window). A site with nothing new for 14 days rests 3 days between reads. Returns the changes to save.
 */
export function adapt(state: SiteState, found: boolean, now: number): Partial<SiteState> {
  let history = [found, ...(state.history ?? [])].slice(0, 10)
  const before = state.times ?? 1; let times = before
  if (history.length >= 10 && history.filter(Boolean).length >= 7) times = Math.min(MAX_TIMES, times + 1)
  else if (history.length >= 5 && history.slice(0, 5).every((h) => !h)) times = Math.max(1, times - 1)
  if (times !== before) history = [] // a new rate starts a new window: it must earn the next step
  const lastNewAt = found ? now : state.lastNewAt
  const stale = lastNewAt !== undefined && now - lastNewAt > 14 * DAY
  return { history, times, ...(found ? { lastNewAt, restUntil: undefined } : {}), ...(stale ? { restUntil: now + 3 * DAY } : {}) }
}

/** May this site be read now? (not while it rests) */
export const awake = (state: SiteState, now: number): boolean => state.restUntil === undefined || state.restUntil <= now
