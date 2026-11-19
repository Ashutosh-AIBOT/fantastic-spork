import React from 'react'
import type { NaukriJobView } from '../../../../../shared/contracts/ipc/naukri-api'
import { ago } from './format'

const tone = (s: number): string => (s >= 70 ? 'nk-score is-high' : s >= 40 ? 'nk-score is-mid' : 'nk-score')

/** One saved job: title, company, facts, skills, why it fits, when Naukri posted it and when the app found it. */
export function JobCard({ job, now, fresh = false, onOpen, onApplied, onApply }: { job: NaukriJobView; now: number; fresh?: boolean; onOpen: (url: string) => void; onApplied?: (key: string, applied: boolean) => void; onApply?: (job: NaukriJobView) => void }): React.JSX.Element {
  return (
    <article className={fresh ? 'nk-card is-fresh' : 'nk-card'} data-testid="naukri-job-card">
      <header className="nk-card-head">
        <h4 title={job.title}>{fresh ? <em className="nk-new">NEW</em> : null}{job.title}</h4>
        <span className={tone(job.score)} title={job.reasons.join(' · ') || 'No match reasons'}>{job.score}</span>
      </header>
      <p className="nk-company">{job.company || 'Company not shown'}</p>
      <p className="nk-facts">
        {[job.experience, job.location || (job.remote ? 'Remote' : null), job.salaryText && !/not disclosed/i.test(job.salaryText) ? job.salaryText : null].filter(Boolean).join(' · ')}
      </p>
      {job.skills.length ? <ul className="nk-skills">{job.skills.slice(0, 6).map((s) => <li key={s}>{s}</li>)}</ul> : null}
      {job.reasons.length ? <p className="nk-why">{job.reasons.slice(0, 2).join(' · ')}</p> : null}
      <footer className="nk-card-foot">
        <span className={job.postedText?.toLowerCase() === 'just now' ? 'nk-posted is-new' : 'nk-posted'}>Posted: {job.postedText ?? 'unknown'}</span>
        <span className="nk-found">Found {ago(job.firstSeen, now)}</span>
        {onApply && !job.appliedAt ? <button type="button" className="nk-primary" onClick={() => onApply(job)} title="Open this job in a window you can watch, then apply after you confirm">Apply…</button> : null}
        {onApplied ? <button type="button" className={job.appliedAt ? 'nk-done' : ''} onClick={() => onApplied(job.key, !job.appliedAt)} title="Tell the app you applied, so it counts">{job.appliedAt ? '✓ Applied' : 'Mark applied'}</button> : null}
        <button type="button" onClick={() => onOpen(job.url)} title="Open this job in your Naukri tab">Open in Naukri</button>
      </footer>
    </article>
  )
}
