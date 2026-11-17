import React, { useState } from 'react'
import { OUTCOMES, OUTCOME_LABEL, OUTCOME_TONE, clock, duration, outcomeCounts, suitesIn, visibleEvents, type ActivityFilter } from './activity-view'
import type { ActivityState } from './use-activity'

export interface ActivityPanelProps extends ActivityState {
  title: string
  intro: string
  /** Controls shown above the filters, e.g. the company picker. */
  extra?: React.ReactNode
}

/** The activity list: outcome summary, filters, rows with reasons and details. */
export function ActivityPanel({ events, loading, error, reload, title, intro, extra }: ActivityPanelProps): React.JSX.Element {
  const [filter, setFilter] = useState<ActivityFilter>({ outcome: 'all', suite: 'all' })
  const [open, setOpen] = useState<string | null>(null)
  const shown = visibleEvents(events, filter)
  const counts = outcomeCounts(events)
  return (
    <section className="ws-settings-section activity-page" aria-label={title}>
      <header className="ws-settings-head">
        <h4>{title}</h4>
        <p>{intro}</p>
      </header>
      {extra}
      <div className="activity-summary" aria-label="Summary">
        {OUTCOMES.map((o) => <span key={o} className={`powers-pill powers-pill--${OUTCOME_TONE[o]}`}>{OUTCOME_LABEL[o]} {counts[o]}</span>)}
      </div>
      <div className="activity-filters">
        <label>Outcome <select value={filter.outcome} onChange={(e) => setFilter({ ...filter, outcome: e.target.value as ActivityFilter['outcome'] })}>
          <option value="all">All</option>{OUTCOMES.map((o) => <option key={o} value={o}>{OUTCOME_LABEL[o]}</option>)}
        </select></label>
        <label>Site <select value={filter.suite} onChange={(e) => setFilter({ ...filter, suite: e.target.value })}>
          <option value="all">All</option>{suitesIn(events).map((s) => <option key={s} value={s}>{s}</option>)}
        </select></label>
        <button type="button" onClick={reload}>Refresh</button>
      </div>
      {error ? <p role="alert" className="powers-error">{error}</p> : null}
      {loading && events.length === 0 ? <p role="status" className="powers-empty">Loading activity…</p> : null}
      {!loading && !error && events.length === 0 ? <p className="powers-empty">Nothing happened in the last 15 minutes.</p> : null}
      {events.length > 0 && shown.length === 0 ? <p className="powers-empty">No events match this filter.</p> : null}
      <ul className="activity-list">
        {shown.map((e) => (
          <li key={e.id} className="activity-row" data-testid="activity-row">
            <button type="button" className="activity-head" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>
              <time>{clock(e.ts)}</time>
              <span className="activity-event">{e.event}</span>
              <span className={`powers-pill powers-pill--${OUTCOME_TONE[e.outcome]}`}>{OUTCOME_LABEL[e.outcome]}</span>
              <span className="activity-ms">{duration(e.durationMs)}</span>
            </button>
            {e.reason ? <p className="activity-reason">{e.reason}</p> : null}
            {open === e.id ? <pre className="activity-detail">{JSON.stringify({ site: e.suiteId ?? e.controller, request: e.corr, ...(e.meta ?? {}) }, null, 2)}</pre> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
