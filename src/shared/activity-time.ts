import type { ActivityPathSegment } from './card-activity'

export interface FormattedActivityTime {
  timeText: string
  timeShort: string
  timeUtc: string
  skewBadge: string | null
  unverified: boolean
}

function pad(n: number, len = 2): string {
  return String(n).padStart(len, '0')
}

export function formatUtcOffset(offsetMin: number): string {
  const sign = offsetMin >= 0 ? '+' : '-'
  const abs = Math.abs(Math.round(offsetMin))
  return `UTC${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
}

export function formatActivityTime(
  t: number,
  skewMs?: number | null,
  tz?: string,
  tzOffsetMin?: number
): FormattedActivityTime {
  const verified = typeof skewMs === 'number' && Number.isFinite(skewMs)
  const effective = t + (verified ? skewMs : 0)
  const d = new Date(effective)
  const offset = typeof tzOffsetMin === 'number' && Number.isFinite(tzOffsetMin)
    ? tzOffsetMin
    : -d.getTimezoneOffset()
  const shifted = new Date(effective + offset * 60_000)

  const yyyy = shifted.getUTCFullYear()
  const mm = pad(shifted.getUTCMonth() + 1)
  const dd = pad(shifted.getUTCDate())
  const hh = pad(shifted.getUTCHours())
  const mi = pad(shifted.getUTCMinutes())
  const ss = pad(shifted.getUTCSeconds())
  const ms = pad(shifted.getUTCMilliseconds(), 3)

  const tzLabel = tz || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'
  const shortTime = `${hh}:${mi}:${ss}.${ms}`
  const timeText = `${yyyy}-${mm}-${dd} ${shortTime} ${tzLabel} (${formatUtcOffset(offset)})`
  const timeUtc = d.toISOString()

  let skewBadge: string | null = null
  if (!verified) {
    skewBadge = 'time not verified'
  } else if (Math.abs(skewMs) > 2000) {
    skewBadge = `clock off by ${(Math.abs(skewMs) / 1000).toFixed(1)} s`
  }

  return { timeText, timeShort: shortTime, timeUtc, skewBadge, unverified: !verified }
}

export function collapseEarthPath(path: readonly ActivityPathSegment[]): {
  collapsedPrefix: ActivityPathSegment[]
  visible: ActivityPathSegment[]
} {
  const idx = path.findIndex(
    (seg) => seg.id === 'earth' || seg.id === 'L6:earth' || seg.name?.toLowerCase() === 'earth'
  )
  if (idx <= 0) return { collapsedPrefix: [], visible: [...path] }
  return {
    collapsedPrefix: path.slice(0, idx),
    visible: path.slice(idx)
  }
}

export function formatPathBreadcrumb(path?: readonly ActivityPathSegment[]): string {
  if (!path || path.length === 0) return ''
  return path.map((s) => s.name || s.id).join(' › ')
}
