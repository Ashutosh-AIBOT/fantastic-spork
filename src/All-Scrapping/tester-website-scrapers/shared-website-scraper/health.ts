import type { Health, Rung } from './types'

/** One run of one site, as kept in the run log (newest first). */
export interface RunRecord {
  at: number
  outcome: 'ok' | 'blocked' | 'error' | 'empty'
  rung: Rung | null
  items: number
  newItems: number
  durationMs: number
  reason?: string
}

export interface HealthResult { health: Health; reason?: string }

const FALLBACK: readonly Rung[] = ['listing', 'selectors', 'browser']

/** healthy: items from a feed, API or structured data. degraded: a fallback rung, or one bad run. broken: 3 bad runs in a row. blocked: the site refused (robots, terms, 403, 429). Never a success the site did not give. */
export function deriveHealth(runs: readonly RunRecord[]): HealthResult {
  const last = runs[0]
  if (!last) return { health: 'degraded', reason: 'Not run yet' }
  if (last.outcome === 'blocked') return { health: 'blocked', reason: last.reason ?? 'The site refused the request' }
  const bad = (r: RunRecord): boolean => r.outcome === 'error' || r.outcome === 'empty'
  if (runs.length >= 3 && runs.slice(0, 3).every(bad)) return { health: 'broken', reason: last.reason ?? 'Three runs in a row found nothing' }
  if (bad(last)) return { health: 'degraded', reason: last.reason ?? 'The last run found nothing' }
  if (last.rung && FALLBACK.includes(last.rung)) return { health: 'degraded', reason: `Read through the ${last.rung} fallback` }
  return { health: 'healthy' }
}
