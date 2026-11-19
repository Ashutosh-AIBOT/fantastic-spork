import React from 'react'
import type { NaukriState } from '../../../../../shared/contracts/ipc/naukri-api'

/** Header of the Naukri control page: title, what it does, live status, Run now and Close. */
export function ControlHeader({ project, st, busy, onRun, onClose }: { project: string; st: NaukriState | null; busy: boolean; onRun: () => void; onClose?: () => void }): React.JSX.Element {
  const blocked = st?.runs[0]?.blocked
  return (
    <header className="nk-ctl-head">
      <div className="nk-ctl-title">
        <span className="nk-ctl-icon" aria-hidden>💼</span>
        <div>
          <h2>Naukri Control · {project}</h2>
          <p>Newest jobs for your resume • Automatic schedule • Run logs • Apply permissions</p>
        </div>
      </div>
      <div className="nk-ctl-actions">
        {st?.running ? <span className="nk-chip is-live"><span className="nk-dot" />{st.progress?.label ?? 'Starting…'}</span>
          : blocked ? <span className="nk-chip is-bad">Naukri showed a check</span>
          : <span className="nk-chip is-ok">Reading through your Naukri tab</span>}
        <button type="button" className="nk-primary" disabled={busy} onClick={onRun}>{busy ? '⏳ Running…' : '▶ Run now'}</button>
        {onClose ? <button type="button" onClick={onClose}>✕ Close</button> : null}
      </div>
    </header>
  )
}
