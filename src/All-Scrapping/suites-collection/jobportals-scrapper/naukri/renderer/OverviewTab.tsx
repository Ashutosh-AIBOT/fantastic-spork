import React from 'react'
import type { NaukriState } from '../../../../../shared/contracts/ipc/naukri-api'
import { ago, inTime } from './format'

/** Overview: the numbers, the best matches right now, and what the last run did. */
export function OverviewTab({ st }: { st: NaukriState }): React.JSX.Element {
  const now = Date.now()
  const top = [...st.jobs].sort((a, b) => b.score - a.score).slice(0, 6)
  const last = st.runs[0]
  const hour = st.jobs.filter((j) => now - Date.parse(j.firstSeen) < 3600_000).length
  return (
    <div className="nk-tab" data-testid="naukri-overview-tab">
      <div className="nk-cards4">
        {([['Jobs saved', st.jobs.length], ['Found in the last hour', hour], ['Fit 70+', st.jobs.filter((j) => j.score >= 70).length], ['Next run', st.running ? 'running' : st.nextRunAt ? inTime(st.nextRunAt, now) : 'off']] as const).map(([l, v]) => (
          <div key={l} className="nk-section nk-stat"><b>{v}</b><span>{l}</span></div>
        ))}
      </div>
      <section className="nk-section">
        <h3>Best matches right now</h3>
        {top.length === 0 ? <p className="nk-empty">No jobs yet. Press Run now.</p> : (
          <ul className="nk-toplist">{top.map((j) => <li key={j.key}><span className="nk-score is-high">{j.score}</span><div><b>{j.title}</b><small>{j.company} · {j.experience ?? 'experience not shown'} · {j.postedText ?? 'posted time unknown'}</small></div></li>)}</ul>
        )}
      </section>
      <section className="nk-section">
        <h3>Last run</h3>
        {last ? <p className="nk-note">{ago(last.at, now)} · {last.trigger} · {Math.round(last.durationMs / 1000)} s · {last.scanned} jobs fit your profile · {last.fresh} new{last.blocked ? ` · stopped: ${last.blocked}` : ''}</p> : <p className="nk-empty">No run yet.</p>}
      </section>
    </div>
  )
}
