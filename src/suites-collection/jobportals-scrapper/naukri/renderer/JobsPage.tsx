import React, { useMemo, useState } from 'react'
import { JobCard } from './JobCard'
import { JobsFilters } from './JobsFilters'
import { DEFAULT_FILTER, filterJobs } from './filter-jobs'
import { ago, inTime } from './format'
import { useNaukri } from './use-naukri'

/** Full page of the jobs the app has found on Naukri: cards with filters, posted time and found time, Run now. Opening a job goes to the person's own Naukri tab. */
export function NaukriJobsPage({ onOpenUrl }: { onOpenUrl?: (url: string) => void }): React.JSX.Element {
  const { state, error, busy, runNow } = useNaukri()
  const [f, setF] = useState(DEFAULT_FILTER)
  const jobs = useMemo(() => filterJobs(state?.jobs ?? [], f), [state, f])
  const now = Date.now()
  const last = state?.runs[0]
  const open = (url: string): void => (onOpenUrl ? onOpenUrl(url) : void window.open(url, '_blank'))
  return (
    <section className="nk-page" aria-label="Naukri jobs" data-testid="naukri-jobs-page">
      <header className="nk-bar">
        <div><h3>Naukri jobs</h3>
          <p>{state ? `${jobs.length} of ${state.jobs.length} jobs · last run ${ago(last?.at, now)}${state.nextRunAt ? ` · next ${inTime(state.nextRunAt, now)}` : ' · schedule off'}` : 'Loading…'}</p></div>
        <button type="button" className="nk-primary" disabled={busy} onClick={() => void runNow()}>{busy ? 'Running…' : 'Run now'}</button>
      </header>
      {error ? <p role="alert" className="nk-error">{error}</p> : null}
      {last?.blocked ? <p role="alert" className="nk-error">{last.blocked}. Open Naukri in its tab, solve the check yourself, then run again.</p> : null}
      <JobsFilters f={f} onChange={setF} />
      {state && state.jobs.length === 0 ? <p className="nk-empty">No jobs saved yet. Press Run now, or turn the schedule on in Naukri Control.</p> : null}
      {state && state.jobs.length > 0 && jobs.length === 0 ? <p className="nk-empty">No job matches these filters.</p> : null}
      {state && !state.profileReady ? <p className="nk-empty">Fit scores are 0 until your job profile is saved (job-profile.json in the app data folder).</p> : null}
      <div className="nk-grid">{jobs.map((j) => <JobCard key={j.key} job={j} now={now} onOpen={open} />)}</div>
    </section>
  )
}
