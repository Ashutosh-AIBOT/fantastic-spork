import React from 'react'
import type { NaukriJobView } from '../../../../shared/contracts/ipc/naukri-api'
import { ago } from './format'

const tone = (s: number): string => (s >= 70 ? 'nk-score is-high' : s >= 40 ? 'nk-score is-mid' : 'nk-score')

/** One saved job: title, company, facts, skills, why it fits, when Naukri posted it and when the app found it. */
export function JobCard({ job, now, onOpen }: { job: NaukriJobView; now: number; onOpen: (url: string) => void }): React.JSX.Element {
  return (
    <article className="nk-card" data-testid="naukri-job-card">
      <header className="nk-card-head">
        <h4 title={job.title}>{job.title}</h4>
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
        <button type="button" onClick={() => onOpen(job.url)}>Open</button>
      </footer>
    </article>
  )
}
