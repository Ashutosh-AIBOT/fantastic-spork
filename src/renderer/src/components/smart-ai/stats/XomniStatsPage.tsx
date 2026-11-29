import React, { useEffect, useMemo, useState } from 'react'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { dayOf, listMetrics, summarize, type DayStats } from '../../../lib/metrics/xomni-metrics'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import { AnalysisSection } from './AnalysisSection'
import { DailyRhythm } from './DailyRhythm'
import { DayBrainPanel } from './DayBrainPanel'
import { DayBars, Kpi, RowBars } from './StatsCharts'

const ENGINES: Array<[string, string]> = [['xomni', 'Xomni'], ['hermes', 'Hermes'], ['openclaw', 'OpenClaw'], ['claude', 'Claude Code'], ['agy', 'AGY']]
const MODES: Array<[string, string]> = [['normal', 'Chat'], ['goals', 'Goals'], ['system', 'System']]
const pct = (a: number, b: number): string => (b ? `${Math.round((a / b) * 100)}%` : '–')

interface Human { actions: number; hours: number }
/** What the person did on the card that day: actions (clicks, edits, keys, opens) and the hours they were active in. */
export function humanByDay(events: ReadonlyArray<{ t: number }>, days: string[]): Record<string, Human> {
  const out: Record<string, Human> = Object.fromEntries(days.map((d) => [d, { actions: 0, hours: 0 }]))
  const hrs: Record<string, Set<number>> = {}
  for (const e of events) { const d = dayOf(e.t); if (!out[d]) continue; out[d]!.actions++; (hrs[d] ??= new Set()).add(new Date(e.t).getHours()) }
  for (const d of days) out[d]!.hours = hrs[d]?.size ?? 0
  return out
}

/** Xomni stats: what Xomni did (turns, how many were answered, how fast, which agent and mode) next to what the person did, day by day. */
export function XomniStatsPage(): React.JSX.Element {
  const ctx = useCurrentCard((s) => s.ctx)
  const [range, setRange] = useState<7 | 30>(7)
  const [all, setAll] = useState(false)
  const [human, setHuman] = useState<Array<{ t: number }>>([])
  const stats: DayStats[] = useMemo(() => summarize(listMetrics(), range, Date.now(), all ? undefined : ctx.cardId), [range, all, ctx.cardId])
  useEffect(() => {
    let live = true
    void window.api?.collections?.activityRead?.({ cardId: ctx.cardId, kinds: ['click', 'edit', 'key', 'open'], limit: 4000 }).then((r) => { if (live && r?.ok) setHuman(r.value) }).catch(() => undefined)
    return () => { live = false }
  }, [ctx.cardId])
  const hum = humanByDay(human, stats.map((d) => d.day))
  const sum = (f: (d: DayStats) => number): number => stats.reduce((a, d) => a + f(d), 0)
  const turns = sum((d) => d.turns); const ok = sum((d) => d.ok)
  const byEngine = ENGINES.map(([k, name]) => ({ name, value: sum((d) => d.byEngine[k] ?? 0) }))
  const byMode = MODES.map(([k, name]) => ({ name, value: sum((d) => d.byMode[k] ?? 0) }))
  const secs = stats.filter((d) => d.turns).map((d) => d.avgSec * d.turns)
  return (
    <div data-testid="xomni-stats" className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title={`Xomni stats · ${ctx.label}`} />
      <div className="xs-bar">
        <span role="group" aria-label="Range">{([7, 30] as const).map((n) => <button key={n} type="button" className={`cx-mode${range === n ? ' on' : ''}`} aria-pressed={range === n} data-testid={`xs-range-${n}`} onClick={() => setRange(n)}>{n} days</button>)}</span>
        <span role="group" aria-label="Scope">{[false, true].map((a) => <button key={String(a)} type="button" className={`cx-mode${all === a ? ' on' : ''}`} aria-pressed={all === a} data-testid={`xs-scope-${a ? 'all' : 'card'}`} onClick={() => setAll(a)}>{a ? 'All cards' : 'This card'}</button>)}</span>
      </div>
      <section aria-label="Xomni" className="xs-sec">
        <h3>What Xomni did</h3>
        <div className="xs-kpis">
          <Kpi label="questions handled" value={String(turns)} />
          <Kpi label="answered" value={pct(ok, turns)} hint="Answered = it replied with text" />
          <Kpi label="failed" value={String(sum((d) => d.failed))} />
          <Kpi label="empty answers" value={String(sum((d) => d.empty))} />
          <Kpi label="average time" value={turns ? `${(secs.reduce((a, b) => a + b, 0) / turns).toFixed(1)} s` : '–'} />
        </div>
        <DayBars label="Xomni turns per day" days={stats.map((d) => ({ day: d.day, values: [d.ok, d.empty, d.failed] }))} parts={[{ name: 'answered', tone: 'ok' }, { name: 'empty', tone: 'warn' }, { name: 'failed', tone: 'bad' }]} />
        <div className="xs-two"><div><h4>By agent</h4><RowBars rows={byEngine} empty="No questions yet." /></div><div><h4>By mode</h4><RowBars rows={byMode} empty="No questions yet." /></div></div>
        <p className="u-muted">Tokens are not measured for the agents yet; they will appear here when the day analysis is added.</p>
      </section>
      <section aria-label="You" className="xs-sec">
        <h3>What you did (this card)</h3>
        <DayBars label="Your actions per day" days={stats.map((d) => ({ day: d.day, values: [hum[d.day]?.actions ?? 0] }))} parts={[{ name: 'actions', tone: 'me' }]} />
      </section>
      <DayBrainPanel />
      <DailyRhythm />
      <AnalysisSection days={stats} />
      <section aria-label="Side by side" className="xs-sec">
        <h3>Day by day</h3>
        <table className="xs-table"><thead><tr><th>Day</th><th>You: actions</th><th>You: active hours</th><th>Xomni: questions</th><th>answered</th><th>avg time</th></tr></thead>
          <tbody>{[...stats].reverse().map((d) => <tr key={d.day} data-testid="xs-day"><td>{d.day}</td><td>{hum[d.day]?.actions ?? 0}</td><td>{hum[d.day]?.hours ?? 0}</td><td>{d.turns}</td><td>{pct(d.ok, d.turns)}</td><td>{d.turns ? `${d.avgSec} s` : '–'}</td></tr>)}</tbody></table>
      </section>
    </div>
  )
}
