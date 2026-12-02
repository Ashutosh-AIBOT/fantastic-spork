import React, { useState } from 'react'
import type { DayExecutionResult, DayResultStatus, GoalComment, MonthGoalNode, YearGoalPlan } from '../../../../../shared/my-goals'

export const RESULT_STATUS_META: Record<DayResultStatus, { label: string; color: string; bg: string }> = {
  pending: { label: 'Pending', color: '#9ca3af', bg: 'rgba(156,163,175,0.12)' },
  partial: { label: 'Partial', color: '#fbbf24', bg: 'rgba(251,191,36,0.14)' },
  completed: { label: 'Completed', color: '#33e6a1', bg: 'rgba(51,230,161,0.14)' },
  exceeded: { label: 'Exceeded', color: '#38bdf8', bg: 'rgba(56,189,248,0.14)' },
  missed: { label: 'Missed', color: '#f87171', bg: 'rgba(248,113,113,0.14)' }
}

/** Local YYYY-MM-DD string (avoids UTC timezone off-by-one errors). */
export function localTodayIso(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** Resolves default week and date for a month, preferring todayIso when present. */
export function resolveDefaultSelection(month: MonthGoalNode, todayIso: string): { week: number; date: string } {
  for (const w of month.weeks) {
    if (w.days.some((d) => d.date === todayIso)) return { week: w.week, date: todayIso }
  }
  const covering = month.weeks.find((w) => w.startDate <= todayIso && todayIso <= w.endDate)
  if (covering) {
    const latestPast = [...covering.days].reverse().find((d) => d.date <= todayIso)
    return { week: covering.week, date: latestPast?.date ?? covering.days[0]?.date ?? '' }
  }
  return { week: month.weeks[0]?.week ?? 1, date: month.weeks[0]?.days[0]?.date ?? '' }
}

export function CollapseToggleBtn({ expanded, onToggle, testId }: { expanded: boolean; onToggle: () => void; testId: string }): React.JSX.Element {
  return (
    <button type="button" data-testid={testId} onClick={onToggle} className="mg-toggle-btn" aria-expanded={expanded}>
      {expanded ? 'Collapse ▴' : 'Expand ▾'}
    </button>
  )
}

export function computeYearStats(plan: YearGoalPlan, resultsByDate: Record<string, DayExecutionResult>) {
  const monthsPlanned = plan.months.filter((m) => m.target.trim() || m.weeks.length > 0).length
  const allDays = plan.months.flatMap((m) => m.weeks.flatMap((w) => w.days))
  const results = Object.values(resultsByDate)
  const daysCompleted = results.filter((r) => r.status === 'completed' || r.status === 'exceeded').length
  const scored = results.filter((r) => typeof r.score === 'number')
  const avgScore = scored.length ? Math.round(scored.reduce((a, r) => a + (r.score ?? 0), 0) / scored.length) : null
  const totalHours = Math.round(results.reduce((a, r) => a + (r.hoursSpent ?? 0), 0) * 10) / 10
  return { monthsPlanned, daysPlanned: allDays.length, daysCompleted, avgScore, totalHours }
}

export function monthCompletion(m: MonthGoalNode, resultsByDate: Record<string, DayExecutionResult>) {
  const days = m.weeks.flatMap((w) => w.days)
  const done = days.filter((d) => {
    const st = resultsByDate[d.date]?.status
    return st === 'completed' || st === 'exceeded'
  }).length
  return { total: days.length, done }
}

/** Displays a compact list of user/agent comments with safe date formatting. */
export function GoalCommentList({ comments, emptyText = 'No comments yet.' }: { comments: GoalComment[]; emptyText?: string }): React.JSX.Element {
  if (!comments.length) return <div className="u-muted" style={{ fontSize: 12 }}>{emptyText}</div>
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 150, overflowY: 'auto' }}>
      {comments.map((c) => {
        const ts = c.at || (c as unknown as { createdAt?: string }).createdAt || ''
        const dateStr = ts ? new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
        return (
          <div key={c.id} style={{ padding: '6px 9px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', fontSize: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
              <strong style={{ color: c.author.includes('agent') || c.author.includes('mcp') ? '#38bdf8' : '#f0f3f6' }}>{c.author}</strong>
              <span className="u-muted">{dateStr}</span>
            </div>
            <div className="u-text">{c.text}</div>
          </div>
        )
      })}
    </div>
  )
}

/** Reusable inline list editor for criteria, milestones, metrics, deliverables, or resources. */
export function EditableTagList({
  title,
  items,
  readOnly,
  placeholder,
  onChange
}: {
  title: string
  items: string[]
  readOnly: boolean
  placeholder: string
  onChange: (next: string[]) => void
}): React.JSX.Element {
  const [draft, setDraft] = useState('')
  const add = (): void => {
    const v = draft.trim()
    if (!v || items.includes(v)) return
    onChange([...items, v])
    setDraft('')
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <strong style={{ fontSize: 12 }} className="u-muted">{title}</strong>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {items.length ? items.map((item, idx) => (
          <span key={`${item}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 8px', borderRadius: 999, fontSize: 12, background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.3)', color: '#e5e7eb' }}>
            {item}
            {!readOnly ? (
              <button type="button" onClick={() => onChange(items.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: 0, lineHeight: 1 }} aria-label={`Remove ${item}`}>×</button>
            ) : null}
          </span>
        )) : <span className="u-muted" style={{ fontSize: 12 }}>None added yet</span>}
      </div>
      {!readOnly ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} placeholder={placeholder} style={{ flex: 1, fontSize: 13 }} className="u-input" />
          <button type="button" onClick={add} className="btn btn-secondary btn-sm">+ Add</button>
        </div>
      ) : null}
    </div>
  )
}
