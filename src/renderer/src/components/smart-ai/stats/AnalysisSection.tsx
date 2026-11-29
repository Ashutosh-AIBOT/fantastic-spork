import React, { useEffect, useState } from 'react'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { analyseDay, gapsOf, periodSummary, type Period } from '../../../lib/analysis/day-analysis'
import type { DayStats } from '../../../lib/metrics/xomni-metrics'

const pct = (a: number, b: number): string => (b ? `${Math.round((a / b) * 100)}%` : '–')
const NOTHING = 'Nothing to fix'

/** Today's analysis, the improvement plan for tomorrow, and the week and month archive (from the card's schedules and Xomni's turns). */
export function AnalysisSection({ days }: { days: DayStats[] }): React.JSX.Element {
  const ctx = useCurrentCard((s) => s.ctx)
  const [sent, setSent] = useState<string[]>([]); const [err, setErr] = useState('')
  const propose = (title: string, evidence: string): void => { setErr(''); void window.api.collections.agentLaneAct({ action: 'propose', title: title.slice(0, 100), why: title, evidence }).then((r) => { if (r.ok) setSent((x) => [...x, title]); else setErr(r.error) }).catch((e) => setErr(String(e))) }
  const [sched, setSched] = useState<Array<{ title: string; cadence: { type: string; at?: string; time?: string }; lastFiredAt?: string | null }>>([])
  useEffect(() => {
    let live = true
    void window.api?.collections?.schedulesList?.({ cardId: ctx.cardId }).then((r) => { if (live && r?.ok) setSched(r.value) }).catch(() => undefined)
    return () => { live = false }
  }, [ctx.cardId])
  const now = new Date()
  const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const todays = sched.filter((s) => s.cadence.type === 'daily' || (s.cadence.type === 'once' && s.cadence.at?.startsWith(key)))
  const starts = todays.map((s) => ({ start: s.cadence.type === 'daily' ? s.cadence.time ?? '00:00' : (s.cadence.at ?? '').slice(11, 16) })).filter((x) => /^\d{2}:\d{2}$/.test(x.start))
  const today = days.at(-1); const yesterday = days.at(-2)
  const report = today ? analyseDay({ today, yesterday, gaps: gapsOf(starts), tasksToday: todays.length }) : null
  const weekFrom = new Date(now); weekFrom.setDate(now.getDate() - ((now.getDay() + 6) % 7)); weekFrom.setHours(0, 0, 0, 0)
  const weekTo = new Date(weekFrom); weekTo.setDate(weekFrom.getDate() + 7)
  const monthFrom = new Date(now.getFullYear(), now.getMonth(), 1); const monthTo = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  const periods: Period[] = [periodSummary('This week', weekFrom, weekTo, sched, days), periodSummary('This month', monthFrom, monthTo, sched, days)]
  return (
    <>
      <section aria-label="Analysis" className="xs-sec" data-testid="xs-analysis">
        <h3>Today's analysis{report?.score !== null && report?.score !== undefined ? ` · score ${report.score}/100` : ''}</h3>
        <ul>{report?.findings.map((f) => <li key={f}>{f}</li>)}</ul>
        <h4>For tomorrow</h4>
        <ol>{report?.improvements.map((f) => <li key={f}>{f}{f.startsWith(NOTHING) ? null : sent.includes(f) ? <span className="u-muted" data-testid="xs-proposed"> · proposed as a ticket</span> : <button type="button" className="pa-info-btn" data-testid="xs-propose" onClick={() => propose(f, report.findings.join(' '))}>Propose as a code ticket</button>}</li>)}</ol>
        {err ? <p role="alert" data-testid="xs-propose-error">{err}</p> : null}
        <p className="u-muted">A ticket only waits on the Code lane page; nothing runs until you approve it there.</p>
      </section>
      <section aria-label="Archive" className="xs-sec" data-testid="xs-archive">
        <h3>Targets and archive</h3>
        <table className="xs-table"><thead><tr><th>Period</th><th>Tasks planned</th><th>Reminders fired</th><th>Completed</th><th>Xomni questions</th><th>answered</th></tr></thead>
          <tbody>{periods.map((p) => <tr key={p.label} data-testid="xs-period"><td>{p.label}</td><td>{p.planned}</td><td>{p.fired}</td><td>{pct(p.fired, p.planned)}</td><td>{p.turns}</td><td>{pct(p.answered, p.turns)}</td></tr>)}</tbody></table>
        <p className="u-muted">"Completed" counts reminders that ran, not tasks you confirmed done. Only the last 30 days of questions are shown.</p>
      </section>
    </>
  )
}
