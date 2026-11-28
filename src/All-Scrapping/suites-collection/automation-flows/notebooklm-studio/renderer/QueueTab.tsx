import React from 'react'
import { STATUSES, STATUS_LABEL, briefOf, progressOf, stepsFor } from '../shared/plan'
import { outputOf } from '../shared/recipes'
import type { Job, Notebook } from '../shared/types'
import { useStudio } from './store'

const copy = (t: string): void => { void navigator.clipboard?.writeText(t) }

function JobCard({ nb, job, onOpen }: { nb: Notebook; job: Job; onOpen: (url: string) => void }): React.JSX.Element {
  const { updateJob, setStatus, removeJob } = useStudio(); const def = outputOf(job.output)
  const next = STATUSES[STATUSES.indexOf(job.status) + 1]
  return (
    <li className="nl-item" data-testid="job">
      <div className="nl-row" style={{ justifyContent: 'space-between' }}><b>{def.icon} {def.label}</b><span className={`nl-chip ${job.status}`} data-testid="job-status">{STATUS_LABEL[job.status]}</span></div>
      <ol className="nl-steps">{stepsFor(nb, job).map((s, i) => <li key={i}>{s.label}{s.copy ? <> <button type="button" className="nl-btn" style={{ padding: '2px 9px' }} onClick={() => copy(s.copy!)}>Copy</button></> : null}</li>)}</ol>
      <div className="nl-row"><button type="button" className="nl-btn primary" data-testid="prepare" onClick={() => { copy(job.instructions); if (job.status === 'planned') setStatus(job.id, 'prepared'); onOpen(nb.url || 'https://notebooklm.google.com') }}>Prepare and open NotebookLM</button>
        {next ? <button type="button" className="nl-btn" data-testid="advance" onClick={() => setStatus(job.id, next)}>Mark {STATUS_LABEL[next].toLowerCase()}</button> : null}<button type="button" className="nl-btn" onClick={() => removeJob(job.id)}>Remove</button></div>
      <div className="nl-grid"><label>Result link<input aria-label="Result link" value={job.resultUrl} onChange={(e) => updateJob(job.id, { resultUrl: e.target.value })} placeholder="Link or file name of what it made" /></label><label>Notes<input aria-label="Notes" value={job.note} onChange={(e) => updateJob(job.id, { note: e.target.value })} placeholder="What to fix or reuse" /></label></div>
    </li>
  )
}

/** The production queue of a notebook: each output as a checklist (open, add sources, paste instructions, generate, collect) with its status, result link and notes. */
export function QueueTab({ nb, onOpen }: { nb: Notebook; onOpen: (url: string) => void }): React.JSX.Element {
  const jobs = useStudio((s) => s.data.jobs).filter((j) => j.notebookId === nb.id); const p = progressOf(jobs)
  return (
    <section className="nl-box" aria-label="Queue">
      <div className="nl-row" style={{ justifyContent: 'space-between' }}><div><h3>Queue ({p.total})</h3><p className="nl-sub" style={{ margin: 0 }}>{p.planned} planned · {p.prepared} prepared · {p.generated} generated · {p.published} published</p></div><button type="button" className="nl-btn" onClick={() => copy(briefOf(nb, jobs))}>Copy production brief</button></div>
      {jobs.length ? <div className="nl-bar" style={{ margin: '10px 0' }} role="img" aria-label="Progress">{STATUSES.map((s, i) => <i key={s} style={{ width: `${(p[s] / p.total) * 100}%`, background: ['var(--text-muted)', 'var(--warning)', 'var(--success)', 'var(--accent)'][i] }} />)}</div> : null}
      {jobs.length === 0 ? <p className="nl-empty" style={{ marginTop: 10 }}>Nothing queued. Pick an output on the Outputs tab and add it.</p> : <ul className="nl-list">{jobs.map((j) => <JobCard key={j.id} nb={nb} job={j} onOpen={onOpen} />)}</ul>}
    </section>
  )
}
