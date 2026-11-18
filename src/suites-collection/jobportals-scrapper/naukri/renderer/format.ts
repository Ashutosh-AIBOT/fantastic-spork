/** "3 min ago", "2 h ago", "4 d ago" for an ISO time; "just now" under a minute. */
export function ago(iso: string | null | undefined, now: number = Date.now()): string {
  const t = iso ? Date.parse(iso) : NaN
  if (!Number.isFinite(t)) return 'never'
  const s = Math.max(0, Math.round((now - t) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86400)} d ago`
}

/** "in 12 min" for a future ISO time; "now" when it has passed. */
export function inTime(iso: string | null | undefined, now: number = Date.now()): string {
  const t = iso ? Date.parse(iso) : NaN
  if (!Number.isFinite(t)) return '—'
  const m = Math.round((t - now) / 60000)
  if (m <= 0) return 'now'
  return m < 60 ? `in ${m} min` : `in ${Math.round(m / 60)} h`
}

export const clock = (iso: string): string => new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
