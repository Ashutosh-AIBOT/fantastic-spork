import React, { useState } from 'react'
import { QuestionDrafts } from './QuestionDrafts'
import { useApply } from './use-apply'

const MEANING: Record<string, string> = {
  applied: '✅ Naukri says the application was sent. It is counted.', 'company-site': '↗ This job applies on the company\'s own site. Nothing was sent through Naukri.',
  check: '⚠️ Naukri is showing a check. Solve it in the Naukri window yourself.', questions: '❓ Naukri is asking questions before it sends the application.',
  unknown: '🔎 Naukri showed something I do not know yet. I saved what it showed so the reader can learn it.'
}

/** The supervised apply, step by step: the job is opened in a window you can watch, you see what Naukri offers, confirm, and only then Apply is pressed (if every limit allows). */
export function ApplyDialog({ job, applyEnabled, onClose, onApplied }: { job: { key: string; title: string; company: string }; applyEnabled: boolean; onClose: () => void; onApplied: (key: string) => void }): React.JSX.Element {
  const { phase, press, close } = useApply(job.key)
  const [sure, setSure] = useState(false)
  const leave = (): void => { close(); onClose() }
  return (
    <div className="nk-dialog-backdrop" role="presentation">
      <div className="nk-dialog" role="dialog" aria-label="Apply to job" data-testid="naukri-apply-dialog">
        <h3>Apply: {job.title}</h3><p className="nk-note">{job.company}</p>
        {phase.kind === 'opening' ? <p>Opening the job in your Naukri session… a window opens so you can watch.</p> : null}
        {phase.kind === 'error' ? <p role="alert" className="nk-error">{phase.message}</p> : null}
        {phase.kind === 'opened' ? <>
          <p className={phase.page.state === 'ready' ? 'nk-on' : 'nk-error'}>{phase.page.detail}</p>
          {phase.page.state === 'ready' ? <>
            {!applyEnabled ? <p role="alert" className="nk-error">Applying is off. Turn it on in Naukri Control → Permissions first.</p> : null}
            <label className="nk-switch"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} /> I want to apply to this job now</label>
            <button type="button" className="nk-primary" disabled={!sure || !applyEnabled} onClick={() => void press()}>Press Apply on Naukri</button>
          </> : null}
        </> : null}
        {phase.kind === 'pressing' ? <p>Pressing Apply and waiting for Naukri…</p> : null}
        {phase.kind === 'done' ? (phase.result.ok ? <>
          <p>{MEANING[phase.result.state] ?? phase.result.detail}</p><p className="nk-note">{phase.result.detail}</p>
          {phase.result.questions.length ? <ul className="nk-toplist">{phase.result.questions.map((q, i) => <li key={i}><div><b>{q.label}</b><small>{q.type}{q.options.length ? `: ${q.options.join(' / ')}` : ''}</small></div></li>)}</ul> : null}
          {phase.result.state === 'questions' ? <><QuestionDrafts jobKey={job.key} /><p className="nk-note">The Naukri window is still open. Press the button below when Naukri accepted your answers.</p><button type="button" onClick={() => { onApplied(job.key); leave() }}>I finished — count it as applied</button></> : null}
        </> : <p role="alert" className="nk-error">{phase.result.reason}</p>) : null}
        <div className="nk-row"><button type="button" onClick={leave}>{phase.kind === 'done' || phase.kind === 'error' ? 'Close' : 'Cancel'}</button></div>
      </div>
    </div>
  )
}
