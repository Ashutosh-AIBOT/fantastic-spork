import React from 'react'
import { formatActivityTime } from '../../../../../shared/activity-time'
import type { ActivityEvent } from '../../../../../shared/card-activity'
import { CardActivityRow } from './CardActivityRow'
import { muted } from './ui'

export interface ActivityDayGroup { day: string; minutes: Array<{ minute: string; events: ActivityEvent[] }> }

/** Newest first, grouped by the event's own local day (its corrected time), then by minute. */
export function groupActivityByDayMinute(events: readonly ActivityEvent[]): ActivityDayGroup[] {
  const days: ActivityDayGroup[] = []
  const sorted = [...events].sort((a, b) => b.t + (b.skewMs ?? 0) - (a.t + (a.skewMs ?? 0)))
  for (const e of sorted) {
    const ft = formatActivityTime(e.t, e.skewMs, e.tz, e.tzOffsetMin)
    const day = ft.timeText.slice(0, 10)
    const minute = ft.timeShort.slice(0, 5)
    let d = days.at(-1)
    if (!d || d.day !== day) { d = { day, minutes: [] }; days.push(d) }
    let m = d.minutes.at(-1)
    if (!m || m.minute !== minute) { m = { minute, events: [] }; d.minutes.push(m) }
    m.events.push(e)
  }
  return days
}

/** The log list: a sticky header per day, a small label per minute, then the rows. */
export function CardActivityList({ events }: { events: readonly ActivityEvent[] }): React.JSX.Element {
  if (events.length === 0) return <span style={{ color: muted }}>Nothing recorded for this filter.</span>
  return (
    <>
      {groupActivityByDayMinute(events).map((d) => (
        <section key={d.day} data-testid={`activity-day-${d.day}`} style={{ display: 'grid', gap: 4 }}>
          <div style={{ position: 'sticky', top: 0, zIndex: 1, padding: '4px 8px', background: 'var(--surface-1)', borderBottom: '1px solid var(--border)', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', color: 'var(--text-muted)' }}>
            {d.day} · {d.minutes.reduce((n, m) => n + m.events.length, 0)} events
          </div>
          {d.minutes.map((m) => (
            <div key={m.minute} data-testid="activity-minute" style={{ display: 'grid', gap: 4 }}>
              <div style={{ fontSize: 10.5, color: muted, fontFamily: 'ui-monospace, monospace', padding: '2px 8px' }}>{m.minute}</div>
              {m.events.map((e, i) => <CardActivityRow key={`${e.t}-${e.cardId}-${i}`} event={e} showPath />)}
            </div>
          ))}
        </section>
      ))}
    </>
  )
}
