import type { RunRecord } from '../health'
import { adapt, awake } from '../schedule/adaptive'
import type { Schedule } from '../schedule/plan'
import type { SiteState, StateStore } from '../state/site-state'

export const DEFAULT_SCHEDULE: Schedule = { timesPerDay: 3, windowStartHour: 6, windowEndHour: 22 }

/** What the reader has learned about each site (kept in memory, saved after every run): the reading rate a site earns where the owner has no rule of their own, and a rest for a quiet one. */
export function createLearned(d: { state?: StateStore; adaptive?: (siteId: string) => boolean; scheduleOf?: (siteId: string) => Schedule; now: () => number }) {
  const cache = new Map<string, SiteState>()
  const of = async (id: string): Promise<SiteState> => { let st = cache.get(id); if (!st) { st = (await d.state?.get(id)) ?? {}; cache.set(id, st) } return st }
  return {
    of,
    /** The schedule in force: the owner's rule, or the default at the rate the site has earned. */
    plan(id: string): Schedule { const base = d.scheduleOf?.(id) ?? DEFAULT_SCHEDULE; const times = cache.get(id)?.times; return d.adaptive?.(id) && times ? { ...base, timesPerDay: times } : base },
    /** May the site be read now (not while it rests)? */
    async awake(id: string): Promise<boolean> { return !d.state || awake(await of(id), d.now()) },
    /** After a run: did it find something new? The rate and the rest follow. */
    async after(id: string, run: RunRecord): Promise<void> {
      if (!d.state) return
      const patch = adapt(await of(id), run.outcome === 'ok' && run.newItems > 0, d.now())
      cache.set(id, { ...(await of(id)), ...patch }); await d.state.patch(id, patch)
    }
  }
}
