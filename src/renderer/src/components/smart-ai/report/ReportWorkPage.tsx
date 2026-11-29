import React, { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import { Kpi } from '../stats/StatsCharts'
import { dayOf, listMetrics, summarize } from '../../../lib/metrics/xomni-metrics'
import type { WorkDayView, WorkKind } from '../../../../../shared/report-centre'

const KIND_LABEL: Record<WorkKind, string> = { plan: '🗓️ Plans', task: '✅ Tasks', scrape: '🕸️ Scraping', cleanup: '🧹 Clean-up', research: '🔬 Research', goal: '🎯 Goals', target: '📍 Targets', note: '📝 Notes' }
const STATUS: Record<string, string> = { done: '✓ done', open: '○ open', missed: '✗ missed', info: '' }
const hm = (t: number): string => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const shift = (n: number): string => dayOf(Date.now() - n * 86_400_000)

/** Report Centre → Xomni Work: what Xomni and the other agents did on one day (today, yesterday or any day of the last 90). */
export function ReportWorkPage(): React.JSX.Element {
  const [day, setDay] = useState(shift(0))
  const [days, setDays] = useState<string[]>([])
  const [view, setView] = useState<WorkDayView | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    const load = (): void => {
      void window.api?.collections?.reportWorkDay?.(day).then((r) => { if (!live) return; if (r?.ok) { setView(r.value); setError(null) } else if (r) setError(r.error) }).catch(() => undefined)
      void window.api?.collections?.reportWorkDays?.().then((r) => { if (live && r?.ok) setDays(r.value) }).catch(() => undefined)
    }
    load()
    const t = setInterval(load, 30_000)
    return () => { live = false; clearInterval(t) }
  }, [day])
  const mark = (taskId: string, status: 'open' | 'done' | 'missed'): void => { void window.api?.collections?.reportTaskUpdate?.({ day, taskId, status }).then((r) => { if (r?.ok) void window.api?.collections?.reportWorkDay?.(day).then((x) => { if (x?.ok) setView(x.value) }); else if (r) setError(r.error) }).catch(() => undefined) }
  const chat = useMemo(() => summarize(listMetrics(), 90).find((s) => s.day === day), [day])
  const older = days.filter((d) => d !== shift(0) && d !== shift(1))
  const kinds = (Object.keys(KIND_LABEL) as WorkKind[]).filter((k) => k !== 'task' && (view?.counts[k] ?? 0) > 0)
  return (
    <div data-testid="report-work" className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title="Xomni Work" />
      <div className="xs-bar" role="group" aria-label="Day">
        <button type="button" className={`cx-mode${day === shift(0) ? ' on' : ''}`} aria-pressed={day === shift(0)} data-testid="rw-today" onClick={() => setDay(shift(0))}>Today</button>
        <button type="button" className={`cx-mode${day === shift(1) ? ' on' : ''}`} aria-pressed={day === shift(1)} data-testid="rw-yesterday" onClick={() => setDay(shift(1))}>Yesterday</button>
        <select aria-label="An older day" data-testid="rw-older" className="rc-select" value={older.includes(day) ? day : ''} onChange={(e) => e.target.value && setDay(e.target.value)}>
          <option value="">Older days…</option>
          {older.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>
      {error ? <p role="alert" className="u-muted">Could not read the journal: {error}</p> : null}
      <section className="xs-sec" aria-label="Summary">
        <h3>{day}</h3>
        <div className="xs-kpis">
          <Kpi label="tasks done" value={`${view?.done ?? 0} / ${view?.tasks.length ?? 0}`} />
          <Kpi label="missed" value={String(view?.missed ?? 0)} />
          <Kpi label="scrapes" value={String(view?.counts.scrape ?? 0)} />
          <Kpi label="clean-ups" value={String(view?.counts.cleanup ?? 0)} />
          <Kpi label="research" value={String(view?.counts.research ?? 0)} />
          <Kpi label="chat turns" value={String(chat?.turns ?? 0)} hint="Questions handled in the Xomni chats that day" />
        </div>
      </section>
      <section className="xs-sec" aria-label="Plan" data-testid="rw-tasks">
        <h3>{day === shift(0) ? "Today's plan" : 'The plan'}</h3>
        {view?.tasks.length ? <ol className="rc-list">{view.tasks.map((t) => <li key={t.taskId} className={`rc-task rc-${t.status}`}><span className="rc-badge">{STATUS[t.status]}</span><span>{t.title}{t.detail ? <small className="u-muted"> · {t.detail}</small> : null}</span><small className="u-muted">{hm(t.t)} · {t.source}{t.goalKey ? ` · goal ${t.goalKey}` : ''}</small><select aria-label={`Status of ${t.title}`} data-testid={`rw-status-${t.taskId}`} className="rc-select" value={t.status} onChange={(e) => mark(t.taskId, e.target.value as 'open' | 'done' | 'missed')}><option value="open">open</option><option value="done">done</option><option value="missed">missed</option></select></li>)}</ol> : <p className="u-muted">No plan was logged for this day. Turn on the day brain (Xomni stats) so Xomni drafts one each morning, or ask an agent to log its tasks.</p>}
      </section>
      {kinds.map((k) => (
        <section key={k} className="xs-sec" aria-label={KIND_LABEL[k]}>
          <h3>{KIND_LABEL[k]}</h3>
          <ul className="rc-list">{view!.events.filter((e) => e.kind === k).map((e) => <li key={e.id} className="rc-task"><span className="rc-badge">{hm(e.t)}</span><span>{e.title}{e.detail ? <small className="u-muted"> · {e.detail}</small> : null}</span><small className="u-muted">{e.source}</small></li>)}</ul>
        </section>
      ))}
      {view && !view.events.length ? <p className="u-muted" data-testid="rw-empty">Nothing has been logged for {day} yet.</p> : null}
    </div>
  )
}
