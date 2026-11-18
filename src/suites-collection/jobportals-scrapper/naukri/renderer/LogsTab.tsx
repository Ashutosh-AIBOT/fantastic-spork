import React from 'react'
import type { NaukriRunLog } from '../../../../shared/contracts/ipc/naukri-api'
import { clock } from './format'

/** Every run, newest first: when, how it started, how many jobs were read and how many were new, and which new jobs. */
export function LogsTab({ runs }: { runs: NaukriRunLog[] }): React.JSX.Element {
  if (runs.length === 0) return <p className="nk-empty" data-testid="naukri-logs-tab">No runs yet. Press Run now.</p>
  return (
    <ol className="nk-logs" data-testid="naukri-logs-tab">
      {runs.map((r) => (
        <li key={r.at}>
          <div className="nk-log-head"><b>{clock(r.at)}</b><span>{r.trigger}</span><span>{Math.round(r.durationMs / 1000)} s</span>
            <span>{r.scanned} read · {r.fresh} new</span>{r.blocked ? <span className="nk-error">stopped</span> : null}</div>
          {r.blocked ? <p className="nk-error">{r.blocked}</p> : null}
          {r.newTitles.length ? <ul>{r.newTitles.map((t) => <li key={t}>{t}</li>)}</ul> : <p className="nk-note">No new jobs in this run.</p>}
        </li>
      ))}
    </ol>
  )
}
