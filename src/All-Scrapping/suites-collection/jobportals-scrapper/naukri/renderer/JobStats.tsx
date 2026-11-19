import React from 'react'
import type { NaukriJobView, NaukriState } from '../../../../../shared/contracts/ipc/naukri-api'
import { ago, inTime } from './format'

/** The strip above the cards: how many jobs, how many came in the last hour, how many fit well, when it last ran and runs next, and live progress. */
export function JobStats({ st, jobs, now }: { st: NaukriState; jobs: NaukriJobView[]; now: number }): React.JSX.Element {
  const hour = jobs.filter((j) => now - Date.parse(j.firstSeen) < 3600_000).length
  const good = jobs.filter((j) => j.score >= 70).length
  const pct = st.progress ? Math.round((st.progress.done / Math.max(1, st.progress.total)) * 100) : 0
  return (
    <div className="nk-stats" data-testid="naukri-stats">
      <div><b>{jobs.length}</b><span>jobs saved</span></div>
      <div><b>{hour}</b><span>found in the last hour</span></div>
      <div><b>{good}</b><span>fit 70+</span></div>
      <div><b>{ago(st.runs[0]?.at, now)}</b><span>last run</span></div>
      <div><b>{st.running ? 'running' : st.nextRunAt ? inTime(st.nextRunAt, now) : 'off'}</b><span>next run</span></div>
      {st.running ? <div className="nk-live" role="status"><span className="nk-dot" />{st.progress?.label ?? 'Starting…'}<i style={{ width: `${pct}%` }} /></div> : null}
    </div>
  )
}
