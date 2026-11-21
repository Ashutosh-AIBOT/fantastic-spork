export const clock = (t: number): string => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const ago = (t: number | null | undefined, now = Date.now()): string => {
  if (!t) return 'never'
  const m = Math.max(0, Math.round((now - t) / 60000))
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`
}
export const when = (t: number, now = Date.now()): string => {
  const m = Math.round((t - now) / 60000)
  return m <= 0 ? 'due now' : m < 60 ? `in ${m} min` : m < 1440 ? `in ${Math.round(m / 60)} h` : `in ${Math.round(m / 1440)} d`
}
export const HEALTH_LABEL: Record<string, string> = { healthy: '● Healthy', degraded: '◐ Degraded', broken: '✖ Broken', blocked: '⛔ Blocked' }
