import { contentHash } from '../../../tester-website-scrapers/shared-website-scraper'
import type { IndexedJob, JobItem } from './types'

const MAX_JOBS = 5000
const CLOSE_AFTER_MISSES = 3
const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** The same job from different portals has one key: its normalized title, company and first city. */
export function jobKey(j: Pick<JobItem, 'title' | 'company' | 'location'>): string {
  return contentHash([norm(j.title), norm(j.company), norm(j.location.split(',')[0] ?? '')])
}

/**
 * Merge one portal's fresh jobs into the index. A known job gains this portal in `seenOn` and a new `lastSeen`; a new job is added; a job of this portal
 * that is missing from the run counts a miss and is marked closed after three misses. The newest 5,000 are kept.
 */
export function mergeJobs(index: readonly IndexedJob[], fresh: readonly JobItem[], portalId: string, now: string): IndexedJob[] {
  const byKey = new Map(index.map((j) => [j.key, { ...j }]))
  const seenNow = new Set<string>()
  for (const j of fresh) {
    const key = jobKey(j)
    seenNow.add(key)
    const old = byKey.get(key)
    if (old) byKey.set(key, { ...old, seenOn: old.seenOn.includes(portalId) ? old.seenOn : [...old.seenOn, portalId], lastSeen: now, missedRuns: 0, closed: false })
    else byKey.set(key, { ...j, key, seenOn: [portalId], firstSeen: now, lastSeen: now, missedRuns: 0, closed: false })
  }
  for (const [key, j] of byKey) {
    if (seenNow.has(key) || !j.seenOn.includes(portalId) || j.seenOn.length > 1) continue
    const missedRuns = j.missedRuns + 1
    byKey.set(key, { ...j, missedRuns, closed: missedRuns >= CLOSE_AFTER_MISSES })
  }
  return [...byKey.values()].sort((a, b) => b.lastSeen.localeCompare(a.lastSeen)).slice(0, MAX_JOBS)
}
