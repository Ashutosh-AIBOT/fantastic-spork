import React, { useCallback, useEffect, useState } from 'react'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { RHYTHM, rhythmMissing } from '../../../lib/planner/rhythm'

/** One click adds the missing daily reminders (plan at 08:00, reviews at 12/15/18, analysis at 21:00) to this card's Schedules & checks. */
export function DailyRhythm(): React.JSX.Element {
  const ctx = useCurrentCard((s) => s.ctx)
  const [missing, setMissing] = useState<number | null>(null); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false)
  const load = useCallback(() => { void window.api?.collections?.schedulesList?.({ cardId: ctx.cardId }).then((r) => { if (r?.ok) setMissing(rhythmMissing(r.value).length) }).catch(() => undefined) }, [ctx.cardId])
  useEffect(load, [load])
  const on = async (): Promise<void> => {
    setBusy(true); setNote('')
    const r = await window.api.collections.schedulesList({ cardId: ctx.cardId }).catch(() => null)
    const path = ctx.path?.map((p) => ({ level: p.level, id: p.id, name: p.name }))
    let n = 0
    for (const i of r?.ok ? rhythmMissing(r.value) : RHYTHM) {
      const a = await window.api.collections.schedulesAdd({ cardId: ctx.cardId, cardPath: path, title: i.title, note: i.note, cadence: { type: 'daily', time: i.time } }).catch(() => null)
      if (a?.ok) n++
    }
    setBusy(false); setNote(`${n} daily reminder(s) added. Pause or remove them any time on Schedules & checks.`); load()
  }
  return (
    <section aria-label="Daily rhythm" className="xs-sec" data-testid="xs-rhythm">
      <h3>Daily rhythm</h3>
      <p className="u-muted">Reminders at {RHYTHM.map((i) => i.time).join(' · ')}: plan the day, review it three times, then read the day analysis. They only remind you; the plan changes when you click.</p>
      {missing === 0 ? <p data-testid="xs-rhythm-on">The daily rhythm is on.</p> : <button type="button" className="pa-info-btn" data-testid="xs-rhythm-add" disabled={busy || missing === null} onClick={() => void on()}>Turn on the daily rhythm</button>}
      {note ? <p role="status" data-testid="xs-rhythm-note">{note}</p> : null}
    </section>
  )
}
