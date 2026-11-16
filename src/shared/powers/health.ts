import type { PowerStatus } from './types'

/** The parts of a source the health of a power is read from. */
export interface HealthSource {
  platform: string
  enabled?: boolean
  workspaceName?: string
  status?: string
  lastScrapeStatus?: string
  lastScrapeError?: string
}

export interface PowerHealth {
  status: PowerStatus
  reason?: string
}

type Verdict = { tone: 'ok' | 'wait' | 'warn' | 'bad'; reason?: string }

function judge(s: HealthSource): Verdict {
  const name = s.workspaceName?.trim() || 'this account'
  switch (s.status) {
    case 'needs-login': return { tone: 'bad', reason: `Sign in again to ${name}.` }
    case 'challenge': return { tone: 'bad', reason: `${name} is asking for a security check.` }
    case 'adapter-broken': return { tone: 'bad', reason: `The reader for ${name} needs an update.` }
    case 'paused': return { tone: 'warn', reason: `${name} is paused.` }
    case 'running': return { tone: 'wait' }
  }
  if (s.lastScrapeStatus === 'error') return { tone: 'warn', reason: s.lastScrapeError?.trim() || `The last read of ${name} failed.` }
  if (s.lastScrapeStatus === 'partial') return { tone: 'warn', reason: `The last read of ${name} was partial.` }
  return { tone: 'ok' }
}

/**
 * How a switched-on power is doing, from the accounts the card has for that site.
 * All fine = connected; some trouble = degraded; all in trouble = error; no account yet = added.
 */
export function powerHealth(sources: readonly HealthSource[] | undefined, suiteId: string): PowerHealth {
  const mine = (sources ?? []).filter((s) => s.platform === suiteId && s.enabled !== false)
  if (mine.length === 0) return { status: 'added', reason: 'No account is connected for this site yet. Add one under Sources.' }
  const verdicts = mine.map(judge)
  const bad = verdicts.filter((v) => v.tone === 'bad')
  const trouble = verdicts.filter((v) => v.tone === 'bad' || v.tone === 'warn')
  if (bad.length === verdicts.length) return { status: 'error', reason: bad[0].reason }
  if (trouble.length > 0) {
    const first = trouble[0].reason
    return { status: 'degraded', reason: mine.length === 1 ? first : `${trouble.length} of ${mine.length} accounts need attention. ${first}` }
  }
  return { status: verdicts.some((v) => v.tone === 'wait') ? 'connecting' : 'connected' }
}
