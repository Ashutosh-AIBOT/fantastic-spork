import React, { useEffect, useState } from 'react'
import type { DayBrainView } from '../../../../shared/day-brain'
import { FormattedAnswer } from './FormattedAnswer'
import { PlanActions } from './PlanActions'

/** In Goals mode: today's draft plan made by the day brain (if it is on and has run). Nothing is scheduled until you click one of the buttons. */
export function DayDraft(): React.JSX.Element | null {
  const [v, setV] = useState<DayBrainView | null>(null); const [open, setOpen] = useState(false)
  useEffect(() => { let live = true; void window.api?.collections?.dayBrainState?.().then((r) => { if (live && r?.ok) setV(r.value) }).catch(() => undefined); return () => { live = false } }, [])
  const d = v?.draft
  if (!d?.text) return null
  return (
    <div data-testid="day-draft" className="cx-plan">
      <div className="pa-note">Draft plan for today, made at {new Date(d.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} by {d.engine}. It is only a draft.</div>
      <button type="button" className="pa-info-btn" data-testid="day-draft-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? 'Hide the plan' : 'Read the plan'}</button>
      {open ? <FormattedAnswer text={d.text} /> : null}
      <PlanActions tasks={d.tasks} />
      <button type="button" className="pa-info-btn" data-testid="day-draft-discard" onClick={() => void window.api.collections.dayBrainAct({ action: 'discard' }).then((r) => { if (r.ok) setV(r.value) })}>Discard the draft</button>
    </div>
  )
}
