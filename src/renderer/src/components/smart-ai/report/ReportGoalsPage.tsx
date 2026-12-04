import React, { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import { Kpi } from '../stats/StatsCharts'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { usePerson } from '../person/use-person-data'
import { ASHUTOSH_ID } from '../../../../../shared/persons'
import { GoalEditBox } from './GoalEditBox'
import { FreelancerGoalsPanel } from './FreelancerGoalsPanel'
import { goalProgress, type WorkEvent } from '../../../../../shared/report-centre'

/** `vp-<slug>-…` card ids belong to that person; every other card is the laptop owner's. */
export const personOfCard = (cardId: string): string => { const m = /^vp-([a-z]+)-/.exec(cardId); return m && m[1] !== 'person' ? `vp-person-${m[1]}` : ASHUTOSH_ID }
const when = (t: number): string => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

/** Report Centre → Goals progress: the life goal, how far each of the 5 stages is, and the goal changes the agents logged. */
export function ReportGoalsPage(): React.JSX.Element {
  const ctx = useCurrentCard((s) => s.ctx)
  const personId = personOfCard(ctx.cardId)
  const { values } = usePerson(personId)
  const [events, setEvents] = useState<WorkEvent[]>([])
  useEffect(() => {
    let live = true
    void window.api?.collections?.reportWorkRecent?.(30).then((r) => { if (live && r?.ok) setEvents(r.value) }).catch(() => undefined)
    return () => { live = false }
  }, [])
  const g = useMemo(() => goalProgress(values, personId, events), [values, personId, events])
  const bar = (pct: number): React.JSX.Element => <span className="xs-track"><span className="xs-fill" style={{ '--xs-w': `${pct}%` } as React.CSSProperties} /></span>
  return (
    <div data-testid="report-goals" className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title="Goals progress" />
      <FreelancerGoalsPanel cardId={ctx.cardId} />
      <section className="xs-sec" aria-label="Life goal">
        <h3>Life goal</h3>
        <p className="rc-goal">{g.headline}</p>
        {g.lines.length ? <ul className="rc-list">{g.lines.map((l) => <li key={l}>{l}</li>)}</ul> : null}
        <div className="xs-kpis"><Kpi label="overall" value={`${g.overallPct}%`} hint="Average of the 5 stages: Not started 0, Behind 25, On track 50, Done 100" /></div>
        {bar(g.overallPct)}
        <GoalEditBox personId={personId} headline={values['goal.headline'] ?? ''} lines={(values['goal.lines'] ?? '').split('\n').filter(Boolean)} />
      </section>
      <section className="xs-sec" aria-label="Stages" data-testid="rg-stages">
        <h3>5 stages to Top 1</h3>
        <ol className="rc-list">{g.stages.map((s) => (
          <li key={s.n} className="rc-stage" data-testid={`rg-stage-${s.n}`}>
            <b>Stage {s.n}</b><span>{s.target || <span className="u-muted">no target written yet</span>}{s.unit ? ` · ${s.unit}` : ''}</span>
            <span className="rc-badge">{s.status}{s.due ? ` · due ${s.due}` : ''}</span>{bar(s.pct)}
          </li>))}</ol>
      </section>
      <section className="xs-sec" aria-label="Changes">
        <h3>Goal changes by the agents (30 days)</h3>
        {g.changes.length ? <ul className="rc-list">{g.changes.map((c) => <li key={c.id} className="rc-task"><span className="rc-badge">{when(c.t)}</span><span>{c.title}{c.detail ? <small className="u-muted"> · {c.detail}</small> : null}</span><small className="u-muted">{c.source}</small></li>)}</ul> : <p className="u-muted">No goal or target was added or changed by an agent in the last 30 days.</p>}
      </section>
    </div>
  )
}
