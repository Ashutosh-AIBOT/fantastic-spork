import type { RunRecord } from '../health'

export interface ReaderNeed { need: 'no-feed' | 'broken'; why: string }

const bad = (r: RunRecord): boolean => r.outcome === 'error' || r.outcome === 'empty'

/**
 * Does a site read through the generic reader need a folder of its own? Needs evidence (two or three runs, newest first).
 * no-feed: the last two runs fell back to headline links, so a pinned feed or page reader would be better.
 * broken: the last three runs found nothing or failed.
 * A site that refuses (robots, terms, 403, 429) never needs a reader: it stays blocked and is never worked around.
 */
export function readerNeed(runs: readonly RunRecord[]): ReaderNeed | null {
  if (runs.length < 2 || runs[0].outcome === 'blocked') return null
  if (runs.length >= 3 && runs.slice(0, 3).every(bad)) return { need: 'broken', why: runs[0].reason ?? 'The last three reads found nothing.' }
  if (runs.slice(0, 2).every((r) => r.rung === 'listing' && !bad(r))) return { need: 'no-feed', why: 'No feed found: it reads only the headline links of the home page.' }
  return null
}
