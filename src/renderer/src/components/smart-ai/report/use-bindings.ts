import { useEffect, useState } from 'react'
import { goalProgress, localDay, rollupDay } from '../../../../../shared/report-centre'
import type { BindingData } from '../../../../../shared/workspace'
import { usePerson } from '../person/use-person-data'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { personOfCard } from './ReportGoalsPage'

/** The live app values a workspace page may read (see BINDINGS): the goal, today's work, the best jobs and leads. Reloaded every minute. */
export function useBindingData(): BindingData {
  const ctx = useCurrentCard((s) => s.ctx)
  const personId = personOfCard(ctx.cardId)
  const { values } = usePerson(personId)
  const [extra, setExtra] = useState<BindingData>({})
  useEffect(() => {
    let live = true
    const api = window.api?.collections
    const load = async (): Promise<void> => {
      const d: BindingData = {}
      try {
        const day = localDay(Date.now()); const w = await api?.reportWorkDay?.(day); const recent = await api?.reportWorkRecent?.(30)
        if (w?.ok) { const v = rollupDay(day, w.value.events); d['work.tasks'] = v.tasks.map((t) => ({ title: t.title, status: t.status })); d['work.done'] = v.done; d['work.open'] = v.open; d['work.missed'] = v.missed; d['work.scrapes'] = v.counts.scrape }
        d['goal.changes'] = recent?.ok ? recent.value.length : 0
        for (const kind of ['jobs', 'leads'] as const) { const f = await api?.reportFeed?.({ kind, day: 'today', pageSize: 5 }); if (f?.ok) { d[`${kind}.top`] = f.value.items.map((i) => ({ title: i.title, org: i.org, score: i.score, url: i.url })); d[`${kind}.today`] = f.value.counts.today } }
      } catch { /* a value that cannot be read stays empty */ }
      if (live) setExtra(d)
    }
    void load()
    const t = setInterval(() => void load(), 60_000)
    return () => { live = false; clearInterval(t) }
  }, [ctx.cardId])
  const g = goalProgress(values, personId)
  const data: BindingData = { 'date.today': localDay(Date.now()), 'card.label': ctx.label, 'goal.headline': g.headline, 'goal.overall': g.overallPct, ...extra }
  for (const s of g.stages) { data[`goal.stage.${s.n}.target`] = s.target; data[`goal.stage.${s.n}.status`] = s.status; data[`goal.stage.${s.n}.pct`] = s.pct }
  return data
}
