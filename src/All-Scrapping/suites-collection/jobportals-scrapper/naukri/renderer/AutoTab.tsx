import React from 'react'
import type { NaukriSettings, NaukriState } from '../../../../../shared/contracts/ipc/naukri-api'
import { clock } from './format'
import { useAutoStatus } from './use-auto'

type Save = (p: Partial<NaukriSettings>) => Promise<void>
const Num = ({ label, value, options, onChange }: { label: string; value: number; options: number[]; onChange: (n: number) => void }): React.JSX.Element => (
  <label>{label} <select aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))}>{[...new Set([...options, value])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
)
const lines = (t: string): string[] => t.split('\n').map((x) => x.trim()).filter(Boolean)

/** Auto apply: switch it on, set every limit (round size and timing, the gap between applications, hourly and daily limits, fit, skip lists, quiet hours), see the queue and the apply log. */
export function AutoTab({ st, onSave }: { st: NaukriState; onSave: Save }): React.JSX.Element {
  const s = st.settings; const { status, reset } = useAutoStatus()
  return (
    <div className="nk-tab" data-testid="naukri-auto-tab">
      <section className="nk-section">
        <h3>🤖 Auto apply</h3>
        <p className="nk-note">Every round the app picks the best jobs for your resume and applies one by one with a random gap. It stops at any Naukri check, skips a job that asks something it has no answer for, and never goes over the limits below.</p>
        <label className="nk-switch"><input type="checkbox" checked={s.autoApply} onChange={(e) => void onSave(e.target.checked ? { autoApply: true, applyEnabled: true } : { autoApply: false })} /> <b>{s.autoApply ? 'Auto apply is on' : 'Auto apply is off'}</b></label>
        {status?.stopped ? <p role="alert" className="nk-error">Stopped: {status.stopped} <button type="button" onClick={() => void reset()}>Start again</button></p> : s.autoApply ? <p className="nk-note">{status?.queue.length ?? 0} job(s) waiting{status?.nextAt ? `, next at ${clock(status.nextAt)}` : ''}.</p> : null}
      </section>
      <section className="nk-section">
        <h3>⏱️ Rounds and limits</h3>
        <div className="nk-row">
          <Num label="Jobs per round" value={s.picksPerRound} options={[1, 2, 3, 5, 8, 10]} onChange={(n) => void onSave({ picksPerRound: n })} />
          <Num label="Round every (min)" value={s.roundEveryMinutes} options={[30, 60, 120, 180, 360]} onChange={(n) => void onSave({ roundEveryMinutes: n })} />
          <Num label="Most per hour" value={s.maxPerHour} options={[1, 2, 3, 5, 8, 10]} onChange={(n) => void onSave({ maxPerHour: n })} />
          <Num label="Most per day" value={s.dailyApplyCap} options={[5, 10, 15, 25, 50]} onChange={(n) => void onSave({ dailyApplyCap: n })} />
        </div>
        <div className="nk-row">
          <Num label="Gap at least (min)" value={s.gapMinMinutes} options={[3, 4, 5, 6, 8, 10]} onChange={(n) => void onSave({ gapMinMinutes: n })} />
          <Num label="Gap at most (min)" value={s.gapMaxMinutes} options={[5, 6, 8, 9, 12, 15, 20]} onChange={(n) => void onSave({ gapMaxMinutes: n })} />
          <Num label="Apply only if fit is at least" value={s.minApplyFit} options={[40, 50, 60, 70, 80]} onChange={(n) => void onSave({ minApplyFit: n })} />
        </div>
        <label className="nk-switch"><input type="checkbox" checked={s.aiAnswers} onChange={(e) => void onSave({ aiAnswers: e.target.checked })} /> Let my AI write answers it has to (from my resume). Off: only saved answers and profile facts.</label>
        <label className="nk-switch"><input type="checkbox" checked={s.quietEnabled} onChange={(e) => void onSave({ quietEnabled: e.target.checked })} /> Quiet hours: do not apply between
          <select aria-label="Quiet from" value={s.quietFrom} onChange={(e) => void onSave({ quietFrom: Number(e.target.value) })}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{h}:00</option>)}</select> and
          <select aria-label="Quiet to" value={s.quietTo} onChange={(e) => void onSave({ quietTo: Number(e.target.value) })}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{h}:00</option>)}</select></label>
      </section>
      <section className="nk-section">
        <h3>🚫 Never apply to</h3>
        <div className="nk-row">
          <label>Companies (one per line)<textarea aria-label="Skip companies" rows={4} defaultValue={s.skipCompanies.join('\n')} onBlur={(e) => void onSave({ skipCompanies: lines(e.target.value) })} /></label>
          <label>Title words (one per line)<textarea aria-label="Skip words" rows={4} defaultValue={s.skipWords.join('\n')} onBlur={(e) => void onSave({ skipWords: lines(e.target.value) })} /></label>
        </div>
      </section>
      <section className="nk-section">
        <h3>📋 Apply log</h3>
        {st.applyLog.length === 0 ? <p className="nk-empty">Nothing applied or tried yet.</p> : <ul className="nk-toplist">{st.applyLog.slice(0, 15).map((e) => <li key={e.at + e.key}><div><b>{e.title || e.key} · {e.company}</b><small>{clock(e.at)} · {e.state} — {e.detail}</small></div></li>)}</ul>}
      </section>
    </div>
  )
}
