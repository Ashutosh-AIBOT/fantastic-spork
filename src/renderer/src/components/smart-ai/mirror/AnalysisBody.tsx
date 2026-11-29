import React from 'react'
import type { AnalysisView, Improvement, ImproveStatus } from '../../../../../shared/mirror'
import { Kpi } from '../stats/StatsCharts'

const hm = (t: number): string => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
const stamp = (t: number): string => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const STATUS: Array<[ImproveStatus, string]> = [['new', 'New'], ['doing', 'In progress'], ['done', 'Done'], ['ignored', 'Ignored']]

/** One day's analysis: what happened (numbers, hours, agents), what stood out with its time, and the summary. */
export function AnalysisBody({ a }: { a: AnalysisView }): React.JSX.Element {
  const d = a.digest; const max = Math.max(1, ...d.byHour)
  return (
    <>
      <section className="xs-sec" aria-label="Summary" data-testid="an-summary"><h3>{a.day} · analysed {stamp(a.generatedAt)} by {a.by}</h3><p>{a.summary}</p>{a.agentError ? <p className="u-muted">The agent step did not finish ({a.agentError}); the rule analysis below is complete.</p> : null}
        <div className="xs-kpis"><Kpi label="events" value={String(d.events)} /><Kpi label="by you" value={String(d.humanEvents)} /><Kpi label="by agents" value={String(d.agentEvents)} /><Kpi label="cards used" value={String(d.cards)} /><Kpi label="errors" value={String(d.errors.reduce((n, e) => n + e.n, 0))} /><Kpi label="window changes" value={String(d.window.minimize + d.window.maximize + d.window.restore)} /></div></section>
      <section className="xs-sec" aria-label="Hours"><h3>Activity by hour</h3><div className="rc-hours" role="img" aria-label="Events per hour">{d.byHour.map((n, h) => <span key={h} className="rc-hour" title={`${h}:00 · ${n} events`}><i className="xs-fill" style={{ '--xs-w': `${(n / max) * 100}%` } as React.CSSProperties} /><small>{h}</small></span>)}</div>
        {Object.keys(d.agents).length ? <p className="u-muted">Agents: {Object.entries(d.agents).map(([k, n]) => `${k} ${n}`).join(' · ')}</p> : null}</section>
      <section className="xs-sec" aria-label="Findings" data-testid="an-findings"><h3>What stood out</h3>
        {a.findings.length ? <ul className="rc-list">{a.findings.map((f) => <li key={f.id} className="rc-task"><span className="rc-badge">{f.kind}</span><span>{f.title}<small className="u-muted"> · {f.detail}</small></span><small className="u-muted">{f.evidence}</small></li>)}</ul> : <p className="u-muted">Nothing stood out.</p>}
        {d.errors.length ? <small className="u-muted">Errors: {d.errors.map((e) => `${e.message} ×${e.n} (${hm(e.firstAt)}–${hm(e.lastAt)})`).join(' · ')}</small> : null}</section>
    </>
  )
}

/** The advice list: status (set by you or an agent), who should act, the evidence, and the time it was added and last changed. */
export function ImprovementList({ list, onMark }: { list: Improvement[]; onMark: (id: string, status: ImproveStatus) => void }): React.JSX.Element {
  return (
    <ul className="rc-list" data-testid="im-list">{list.map((i) => (
      <li key={i.id} className={`rc-imp rc-${i.status}`} data-testid={`im-${i.id}`}>
        <span className="rc-main"><b>{i.text}</b><small className="u-muted">{i.why}</small>{i.note ? <small className="u-muted">Note: {i.note}</small> : null}<small className="u-muted">For: {i.who} · added {stamp(i.addedAt)} ({i.day}) by {i.by}{i.updatedAt !== i.addedAt ? ` · changed ${stamp(i.updatedAt)}` : ''}</small></span>
        <select aria-label={`Status of ${i.text}`} className="rc-select" value={i.status} data-testid={`im-status-${i.id}`} onChange={(e) => onMark(i.id, e.target.value as ImproveStatus)}>{STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </li>))}</ul>
  )
}
