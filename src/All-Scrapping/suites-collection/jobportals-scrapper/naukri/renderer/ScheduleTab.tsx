import React from 'react'
import type { NaukriState } from '../../../../../shared/contracts/ipc/naukri-api'
import { ago, inTime } from './format'

const EVERY = [[30, 'every 30 minutes'], [60, 'every hour'], [120, 'every 2 hours'], [360, 'every 6 hours'], [720, 'twice a day'], [1440, 'once a day']] as const

/** Schedule: the scraper on or off, how often, when it last ran and when it runs next. */
export function ScheduleTab({ st, busy, onSave, onRun }: { st: NaukriState; busy: boolean; onSave: (p: Partial<NaukriState['settings']>) => Promise<void>; onRun: () => Promise<void> }): React.JSX.Element {
  const s = st.settings
  return (
    <div className="nk-tab nk-section" data-testid="naukri-schedule-tab"><h3>⏱️ Automatic schedule</h3>
      <label className="nk-switch"><input type="checkbox" checked={s.enabled} onChange={(e) => void onSave({ enabled: e.target.checked })} /> <b>{s.enabled ? 'Schedule is on' : 'Schedule is off'}</b></label>
      <div className="nk-row">
        <label>Run <select value={s.everyMinutes} onChange={(e) => void onSave({ everyMinutes: Number(e.target.value) })}>{EVERY.map(([m, l]) => <option key={m} value={m}>{l}</option>)}</select></label>
        <button type="button" className="nk-primary" disabled={busy} onClick={() => void onRun()}>{busy ? 'Running…' : 'Run now'}</button>
      </div>
      <dl className="nk-facts-list">
        <dt>Last run</dt><dd>{st.runs[0] ? `${ago(st.runs[0].at)} (${st.runs[0].trigger}, ${Math.round(st.runs[0].durationMs / 1000)} s)` : 'never'}</dd>
        <dt>Next run</dt><dd>{st.nextRunAt ? inTime(st.nextRunAt) : 'schedule is off'}</dd>
        <dt>Saved jobs</dt><dd>{st.jobs.length}</dd>
      </dl>
      <p className="nk-note">The app must be open for scheduled runs. A run uses your signed-in Naukri tab session and stops at any check Naukri shows.</p>
    </div>
  )
}
