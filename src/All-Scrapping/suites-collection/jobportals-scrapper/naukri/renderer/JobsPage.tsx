import React, { useMemo, useRef, useState } from 'react'
import { ApplyDialog } from './ApplyDialog'
import { JobCard } from './JobCard'
import { JobStats } from './JobStats'
import { JobsFilters } from './JobsFilters'
import { DEFAULT_FILTER, filterJobs } from './filter-jobs'
import { useNaukri } from './use-naukri'

/** Full page of the jobs found on Naukri: live (updates when a run changes anything), stats, filters, cards with posted and found times. A first visit starts the first run itself. */
export function NaukriJobsPage({ onOpenUrl, onClose }: { onOpenUrl?: (url: string) => void; onClose?: () => void }): React.JSX.Element {
  const { state, error, busy, runNow } = useNaukri({ autoRun: true })
  const [f, setF] = useState(DEFAULT_FILTER)
  const [applying, setApplying] = useState<{ key: string; title: string; company: string } | null>(null)
  const openedAt = useRef(Date.now())
  const jobs = useMemo(() => filterJobs(state?.jobs ?? [], f), [state, f])
  const now = Date.now()
  const last = state?.runs[0]
  const open = (url: string): void => (onOpenUrl ? onOpenUrl(url) : void window.open(url, '_blank'))
  return (
    <section className="nk-page nk-full" aria-label="Naukri jobs" data-testid="naukri-jobs-page">
      <header className="nk-bar">
        <div><h3>Naukri jobs</h3><p>Newest jobs for your profile, updated live.</p></div>
        <div className="nk-ctl-actions"><button type="button" className="nk-primary" disabled={busy} onClick={() => void runNow()}>{busy ? 'Running…' : 'Run now'}</button>{onClose ? <button type="button" onClick={onClose}>✕ Close</button> : null}</div>
      </header>
      {state ? <JobStats st={state} jobs={state.jobs} now={now} /> : null}
      {error ? <p role="alert" className="nk-error">{error}</p> : null}
      {last?.blocked ? <p role="alert" className="nk-error">{last.blocked}. Open Naukri in its tab, solve the check yourself, then run again.</p> : null}
      <JobsFilters f={f} onChange={setF} />
      <div className="nk-scroll">
        {state && state.jobs.length === 0 ? <p className="nk-empty">{busy ? 'Reading Naukri for the first time… jobs appear here as soon as the run finishes.' : 'No jobs saved yet. Press Run now.'}</p> : null}
        {state && state.jobs.length > 0 && jobs.length === 0 ? <p className="nk-empty">No job matches these filters.</p> : null}
        {state && !state.profileReady ? <p className="nk-empty">Fit scores are 0 until your job profile is saved (job-profile.json in the app data folder).</p> : null}
        <div className="nk-grid">{jobs.map((j) => <JobCard key={j.key} job={j} now={now} fresh={Date.parse(j.firstSeen) > openedAt.current} onOpen={open} onApplied={(k, a) => void window.api?.naukri?.markApplied(k, a)} onApply={setApplying} />)}</div>
      </div>
      {applying ? <ApplyDialog job={applying} applyEnabled={Boolean(state?.settings.applyEnabled)} onClose={() => setApplying(null)} onApplied={(k) => void window.api?.naukri?.markApplied(k, true)} /> : null}
    </section>
  )
}
