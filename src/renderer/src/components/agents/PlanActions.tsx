import React, { useEffect, useMemo, useState } from 'react'
import { useCurrentCard } from '../../lib/activity/use-card-activity'
import { planDay, type PlanTask } from '../../lib/planner/day-plan'

const REVIEW_TIMES = ['12:00', '15:00', '18:00']
const REVIEW_TITLE = 'Review today\'s plan'
const pad = (n: number): string => String(n).padStart(2, '0')
const today = (d = new Date()): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/**
 * Under a Goals answer that came with tasks: shows them placed on today's clock (after what is already scheduled today)
 * and adds them to this card's Schedules & checks only when the person clicks: once today, or repeating every day.
 */
export function PlanActions({ tasks }: { tasks: PlanTask[] }): React.JSX.Element {
  const ctx = useCurrentCard((s) => s.ctx)
  const [busy, setBusy] = useState<string | null>(null); const [note, setNote] = useState('')
  const [existing, setExisting] = useState<PlanTask[]>([])
  useEffect(() => {
    let live = true
    void window.api?.collections?.schedulesList?.({ cardId: ctx.cardId }).then((r) => {
      if (!live || !r?.ok) return
      const t = today()
      setExisting(r.value.filter((s) => s.enabled && (s.cadence.type === 'daily' || (s.cadence.type === 'once' && s.cadence.at.startsWith(t)))).map((s) => ({ title: s.title, minutes: 30, priority: 1 as const, fixedAt: s.cadence.type === 'daily' ? s.cadence.time : s.cadence.type === 'once' ? s.cadence.at.slice(11, 16) : undefined })))
    }).catch(() => undefined)
    return () => { live = false }
  }, [ctx.cardId])
  const plan = useMemo(() => planDay([...existing, ...tasks], { now: new Date() }), [existing, tasks])
  const mine = plan.plan.filter((p) => tasks.some((t) => t.title === p.title && !existing.some((e) => e.title === p.title)))
  const add = async (kind: 'today' | 'daily'): Promise<void> => {
    setBusy(kind); setNote('')
    const path = ctx.path?.map((p) => ({ level: p.level, id: p.id, name: p.name }))
    let n = 0; let failed = 0
    for (const p of mine) {
      const r = await window.api.collections.schedulesAdd({ cardId: ctx.cardId, cardPath: path, title: p.title, note: [p.card ? `Card: ${p.card}` : '', p.reason, p.goal ? `Goal: ${p.goal}` : '', `${p.minutes} min`].filter(Boolean).join(' · '), cadence: kind === 'daily' ? { type: 'daily', time: p.start } : { type: 'once', at: `${today()}T${p.start}` } }).catch(() => null)
      if (r?.ok) n++; else failed++
    }
    // Review points every 3 hours (D4): a reminder to run "Review my plan"; the plan only changes if something important changed.
    let reviews = 0
    if (kind === 'today' && n > 0) {
      const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
      for (const t of REVIEW_TIMES.filter((x) => Number(x.slice(0, 2)) * 60 > nowMin)) {
        const r = await window.api.collections.schedulesAdd({ cardId: ctx.cardId, cardPath: path, title: REVIEW_TITLE, note: 'Open Xomni → Goals → Review my plan', cadence: { type: 'once', at: `${today()}T${t}` } }).catch(() => null)
        if (r?.ok) reviews++
      }
    }
    setBusy(null)
    setNote(`${n} task(s) added to Schedules & checks${failed ? `, ${failed} could not be added` : ''}${reviews ? `, plus ${reviews} plan review reminder(s)` : ''}${plan.dropped.length ? `; ${plan.dropped.length} did not fit today` : ''}.`)
  }
  if (!tasks.length) return <></>
  return (
    <div data-testid="plan-actions" className="cx-plan">
      <div className="pa-note">Today's plan{existing.length ? ' (after what is already scheduled)' : ''}</div>
      <ol>{mine.map((p) => <li key={p.title} data-testid="plan-task"><b>{p.start}–{p.end}</b> {p.card ? <span className="mg-badge" style={{ marginRight: 6, background: 'rgba(99,102,241,0.16)', color: '#a5b4fc' }}>{p.card}</span> : null}{p.title}{p.reason ? <span className="u-muted"> · {p.reason}</span> : null}</li>)}</ol>
      {plan.dropped.length ? <div className="pa-note">Did not fit today: {plan.dropped.map((d) => d.title).join(', ')}</div> : null}
      <div className="pa-actions">
        <button type="button" className="pa-info-btn" data-testid="plan-add-today" disabled={busy !== null || !mine.length} onClick={() => void add('today')}>Add to today's schedule</button>
        <button type="button" className="pa-info-btn" data-testid="plan-add-daily" disabled={busy !== null || !mine.length} onClick={() => void add('daily')}>Repeat every day</button>
      </div>
      {note ? <div role="status" className="pa-note" data-testid="plan-note">{note}</div> : null}
    </div>
  )
}
