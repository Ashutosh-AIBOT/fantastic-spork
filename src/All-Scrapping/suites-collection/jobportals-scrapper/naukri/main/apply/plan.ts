import type { NaukriJobView, NaukriSettings, NaukriState } from '../../../../../../shared/ipc-contract'
import { applyCandidates } from '../agent-answers'

type Cfg = Pick<NaukriSettings, 'picksPerRound' | 'minApplyFit' | 'skipCompanies' | 'skipWords' | 'gapMinMinutes' | 'gapMaxMinutes' | 'quietEnabled' | 'quietFrom' | 'quietTo'>

/** A job the person asked never to apply to (company or title word). */
const skipped = (j: NaukriJobView, c: Cfg): boolean => c.skipCompanies.some((x) => j.company.toLowerCase().includes(x)) || c.skipWords.some((x) => j.title.toLowerCase().includes(x))

/** This round's jobs: the best fits for the person's years of experience that were not applied to, not tried before, and not on a skip list. */
export function pickRound(st: NaukriState, years: number, tried: ReadonlySet<string>, c: Cfg): NaukriJobView[] {
  return applyCandidates(st, years, c.minApplyFit).filter((j) => !tried.has(j.key) && !skipped(j, c)).slice(0, c.picksPerRound)
}

/** The wait before the next application, a random time between the two limits (rand is 0 to 1). */
export const nextGapMs = (c: Pick<Cfg, 'gapMinMinutes' | 'gapMaxMinutes'>, rand: () => number): number => Math.round((c.gapMinMinutes + rand() * (c.gapMaxMinutes - c.gapMinMinutes)) * 60_000)

/** Are quiet hours on and is `hour` inside them (a window such as 23 to 7 wraps past midnight)? */
export const inQuietHours = (c: Pick<Cfg, 'quietEnabled' | 'quietFrom' | 'quietTo'>, hour: number): boolean =>
  c.quietEnabled && c.quietFrom !== c.quietTo && (c.quietFrom < c.quietTo ? hour >= c.quietFrom && hour < c.quietTo : hour >= c.quietFrom || hour < c.quietTo)
