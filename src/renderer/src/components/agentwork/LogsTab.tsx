import React, { useState } from 'react'
import type { ProjectSlice } from './agentwork-store'

const LEVELS = ['all', 'errors'] as const

export function LogsTab({ slice }: { slice: ProjectSlice }): React.JSX.Element {
  const withSession = slice.runs.filter((r) => r.sessionId)
  const [picked, setPicked] = useState<string | null>(null)
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('all')
  const run = withSession.find((r) => r.id === picked) ?? withSession[0]
  const sessionId = run?.sessionId
  const all = sessionId ? (slice.events[sessionId] ?? []) : []
  const events = level === 'errors' ? all.filter((e) => /error|fail/i.test(e.type)) : all
  const err = sessionId ? slice.eventsError[sessionId] : ''

  return (
    <div className="aw-tab" data-testid="aw-logs">
      {withSession.length === 0 ? (
        <p className="aw-empty">Start an audit to see its live events here.</p>
      ) : (
        <>
          <div className="aw-toolbar">
            <select value={run?.id} onChange={(e) => setPicked(e.target.value)} aria-label="Run">
              {withSession.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} · {new Date(r.startedAt).toLocaleTimeString()}
                </option>
              ))}
            </select>
            <select value={level} onChange={(e) => setLevel(e.target.value as (typeof LEVELS)[number])} aria-label="Filter">
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          {err && <p className="aw-error">{err}</p>}
          {events.length === 0 && !err && <p className="aw-empty">No events yet.</p>}
          <ol className="aw-events">
            {events.map((e, i) => (
              <li key={i} className={/error|fail/i.test(e.type) ? 'aw-event-error' : undefined}>
                <span className="aw-sub">{e.timestamp}</span> <strong>{e.type}</strong> {e.message}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
