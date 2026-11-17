// Small visual pieces of the card dashboard: count-up number, ring, mood spark, freshness line, source chip.
import type React from 'react'
import { useEffect, useState } from 'react'
import type { DashboardSource, InsightMood } from '../../../../shared/dashboard-contract'
import { dashboardApi } from '../../../../renderer/src/lib/dashboard-api'
import { reducedMotion, age } from './format'

export function CountUp({ value, suffix = '' }: { value: number; suffix?: string }): React.ReactElement {
  const [shown, setShown] = useState(value)
  useEffect(() => {
    if (reducedMotion() || value <= 0) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number): void => {
      const progress = Math.min(1, (now - start) / 400)
      setShown(Math.round(value * progress))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  // Under reduced motion (or at zero) the final number is rendered directly;
  // no synchronous setState is needed just to settle it.
  const display = reducedMotion() || value <= 0 ? value : shown
  return (
    <span>
      {display}
      {suffix}
    </span>
  )
}

export function Ring({ value }: { value: number | null }): React.ReactElement {
  const percent = value === null ? 0 : Math.min(100, Math.max(0, value))
  const radius = 20
  const circumference = 2 * Math.PI * radius
  return (
    <div className="dash-ring" aria-hidden="true">
      <svg viewBox="0 0 48 48" width="48" height="48">
        <circle cx="24" cy="24" r={radius} className="dash-ring-track" />
        {value !== null ? (
          <circle
            cx="24"
            cy="24"
            r={radius}
            className="dash-ring-value"
            strokeDasharray={`${(percent / 100) * circumference} ${circumference}`}
            transform="rotate(-90 24 24)"
          />
        ) : null}
      </svg>
      <span className="dash-ring-label">{value === null ? '—' : `${percent}%`}</span>
    </div>
  )
}

export function MoodSpark({
  points
}: {
  points: Array<{ atIso: string; mood: InsightMood }>
}): React.ReactElement {
  const width = 150
  const height = 40
  const level: Record<InsightMood, number> = { tense: 0, neutral: 1, good: 2 }
  const step = points.length > 1 ? width / (points.length - 1) : width
  const coords = points.map((point, index) => {
    const x = index * step
    const y = height - 6 - (level[point.mood] / 2) * (height - 12)
    return `${x},${y}`
  })
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="dash-spark"
      role="img"
      aria-label="Client mood trend"
    >
      <polyline points={coords.join(' ')} className="dash-spark-line" />
      {coords.map((coord, index) => {
        const [x, y] = coord.split(',')
        return <circle key={index} cx={x} cy={y} r="2" className="dash-spark-dot" />
      })}
    </svg>
  )
}

export function FreshnessLine({
  lastUpdatedAt,
  syncState,
  busy,
  onOpen,
  onSync
}: {
  lastUpdatedAt: string | null
  syncState: 'idle' | 'syncing' | 'error'
  busy: boolean
  onOpen: () => void
  onSync: () => void
}): React.ReactElement {
  const [nextRunAt, setNextRunAt] = useState<string | null>(null)
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let alive = true
    dashboardApi()
      .getSchedules()
      .then((state) => {
        if (!alive) return
        setEnabled(state.settings.slackSync.enabled)
        setNextRunAt(state.nextRunAt)
      })
      .catch(() => undefined)
    const off = dashboardApi().onSchedulesChanged((state) => {
      if (!alive) return
      setEnabled(state.settings.slackSync.enabled)
      setNextRunAt(state.nextRunAt)
    })
    const tick = window.setInterval(() => setNow(Date.now()), 1000)
    return () => {
      alive = false
      off()
      window.clearInterval(tick)
    }
  }, [])

  const seconds = nextRunAt ? Math.ceil((new Date(nextRunAt).getTime() - now) / 1000) : null
  const countdown =
    seconds === null
      ? null
      : seconds <= 0
        ? 'any moment'
        : seconds < 60
          ? `${seconds}s`
          : seconds < 3600
            ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
            : `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`

  return (
    <div className="dash-fresh">
      <button
        type="button"
        className="dash-fresh-main"
        onClick={onOpen}
        title="Open schedules"
        data-testid="dash-freshness"
      >
        <span className={`dash-fresh-dot${busy ? ' is-live' : ''}`} aria-hidden="true" />
        {busy ? (
          <span>Syncing now…</span>
        ) : lastUpdatedAt ? (
          <span>Updated {age(lastUpdatedAt)}</span>
        ) : (
          <span>No sync yet</span>
        )}
        <span className="dash-fresh-sep">·</span>
        <span className="dash-fresh-muted">
          {syncState === 'error'
            ? 'sync needs attention'
            : enabled === false
              ? 'sync paused'
              : countdown
                ? `next sync in ${countdown}`
                : 'auto-sync on'}
        </span>
      </button>
      <button
        type="button"
        className="dash-fresh-sync"
        onClick={onSync}
        disabled={busy}
        title="Sync this project now"
      >
        {busy ? 'Syncing…' : 'Sync'}
      </button>
    </div>
  )
}

export function SourceChip({
  source,
  onJump
}: {
  source: DashboardSource
  onJump?: () => void
}): React.ReactElement {
  const label = source === 'ours' ? 'Our Team' : 'Client'
  const className = `dash-source ${source === 'ours' ? 'is-ours' : 'is-client'}`
  if (!onJump) return <span className={className}>{label}</span>
  return (
    <button
      type="button"
      className={className}
      onClick={onJump}
      title="Open and highlight this message"
    >
      {label}
    </button>
  )
}

