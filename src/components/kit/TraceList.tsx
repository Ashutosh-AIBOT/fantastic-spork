import React from 'react'
import type { TraceEvent } from '../../shared/trace'

const clock = (iso: string): string => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })

/** One line per call: time, what, how it ended and why. Newest first. Never shows message text or keys. */
export function TraceList({ events, empty }: { events: readonly TraceEvent[]; empty: string }): React.JSX.Element {
  if (events.length === 0) return <p className="slot-empty">{empty}</p>
  const rows = [...events].sort((a, b) => b.ts.localeCompare(a.ts))
  return (
    <ol className="slot-trace" aria-label="Calls in the last 15 minutes">
      {rows.map((e) => (
        <li key={e.id} className={`slot-trace-row is-${e.outcome}`}>
          <time>{clock(e.ts)}</time>
          <span className="slot-trace-event">{e.event}</span>
          <span className="slot-trace-outcome">{e.outcome}</span>
          {e.reason ? <small>{e.reason}</small> : null}
        </li>
      ))}
    </ol>
  )
}
