import type { ScraperHealth } from '../../../../shared/contracts/ipc'

export const HEALTH_LABEL: Record<ScraperHealth, string> = { healthy: 'Healthy', degraded: 'Degraded', broken: 'Broken', blocked: 'Blocked' }
export const HEALTH_COLOR: Record<ScraperHealth, string> = { healthy: 'var(--success)', degraded: 'var(--warning)', broken: 'var(--danger)', blocked: 'var(--danger)' }

export function ago(at: number | null | undefined, now = Date.now()): string {
  if (!at) return 'never'
  const s = Math.max(0, Math.round((now - at) / 1000))
  if (s < 60) return `${s}s ago`
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return `${Math.round(s / 86400)} d ago`
}

export const clock = (at: number): string => new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
