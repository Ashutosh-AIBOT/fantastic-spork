import React, { useState } from 'react'
import type { DayExecutionResult, DayGoalNode, MonthGoalNode, WeekGoalNode } from '../../../../../shared/my-goals'
import type { SystemModeState } from '../../../../../shared/system-mode'
import { MyGoalsDayDetail } from './MyGoalsDayDetail'
import { CollapseToggleBtn, EditableTagList, GoalCommentList, resolveDefaultSelection, RESULT_STATUS_META } from './MyGoalsWidgets'

/** Month -> Week -> Day drill-down editor inside MyGoals, defaulting to today's date with collapsed upper cards. */
export function MyGoalsMonthWeekView({
  year,
  yearTarget,
  month,
  todayIso,
  resultsByDate,
  systemMode,
  readOnlyPlan,
  onJumpToday,
  onSaveMonth,
  onSaveResult,
  onRunDelta,
  onRunQueue,
  onToggleTask
}: {
  year: number
  yearTarget: string
  month: MonthGoalNode
  todayIso: string
  resultsByDate: Record<string, DayExecutionResult>
  systemMode: SystemModeState | null
  readOnlyPlan: boolean
  onJumpToday: () => void
  onSaveMonth: (nextMonth: MonthGoalNode, changeNote: string) => Promise<void>
  onSaveResult: (date: string, patch: Partial<Omit<DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>>) => Promise<void>
  onRunDelta: () => Promise<void>
  onRunQueue: () => Promise<void>
  onToggleTask?: (taskId: string, enabled: boolean) => Promise<void>
}): React.JSX.Element {
  const initialSel = resolveDefaultSelection(month, todayIso)
  const isCurrentMonth = month.month === Number(todayIso.slice(5, 7)) && year === Number(todayIso.slice(0, 4))
  const [target, setTarget] = useState(month.target)
  const [milestones, setMilestones] = useState<string[]>(month.milestones)
  const [metrics, setMetrics] = useState<string[]>(month.metrics)
  const [monthExpanded, setMonthExpanded] = useState(false)
  const [weekExpanded, setWeekExpanded] = useState(false)
  const [selectedWeek, setSelectedWeek] = useState<number>(initialSel.week)
  const [selectedDate, setSelectedDate] = useState<string>(initialSel.date)
  const [newDayDate, setNewDayDate] = useState(isCurrentMonth ? todayIso : `${year}-${String(month.month).padStart(2, '0')}-01`)

  const weekNode = month.weeks.find((w) => w.week === selectedWeek) ?? null
  const [weekTitle, setWeekTitle] = useState(weekNode?.title ?? '')
  const [weekTarget, setWeekTarget] = useState(weekNode?.target ?? '')
  const [weekDeliverables, setWeekDeliverables] = useState<string[]>(weekNode?.deliverables ?? [])

  const selectWeek = (w: WeekGoalNode): void => {
    setSelectedWeek(w.week)
    const todayInWeek = w.days.find((d) => d.date === todayIso)?.date
    setSelectedDate(todayInWeek ?? w.days[0]?.date ?? '')
    setWeekTitle(w.title)
    setWeekTarget(w.target)
    setWeekDeliverables(w.deliverables)
  }

  const dayNode = weekNode?.days.find((d) => d.date === selectedDate) ?? null

  const ensureWeek = (wNum: number): MonthGoalNode => {
    if (month.weeks.some((w) => w.week === wNum)) return month
    const w: WeekGoalNode = { week: wNum, title: `Week ${wNum}`, startDate: newDayDate, endDate: newDayDate, target: '', deliverables: [], comments: [], days: [] }
    return { ...month, target, milestones, metrics, weeks: [...month.weeks, w].sort((a, b) => a.week - b.week) }
  }

  const handleAddWeek = async (): Promise<void> => {
    const nextNum = (month.weeks.at(-1)?.week ?? 0) + 1
    await onSaveMonth(ensureWeek(nextNum), `Added Week ${nextNum} to ${month.name}`)
    setSelectedWeek(nextNum)
    setWeekTitle(`Week ${nextNum}`)
    setWeekTarget('')
    setWeekDeliverables([])
  }

  const handleSaveWeek = async (): Promise<void> => {
    if (!weekNode) return
    const nextWeeks = month.weeks.map((w) => (w.week === weekNode.week ? { ...w, title: weekTitle, target: weekTarget, deliverables: weekDeliverables } : w))
    await onSaveMonth({ ...month, target, milestones, metrics, weeks: nextWeeks }, `Updated ${month.name} W${weekNode.week}`)
  }

  const createDay = async (dateStr: string): Promise<void> => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return
    const base = ensureWeek(selectedWeek)
    const nextDay: DayGoalNode = { date: dateStr, title: `Plan for ${dateStr}`, objective: '', points: [], resources: [], comments: [] }
    const nextWeeks = base.weeks.map((w) => (w.week === selectedWeek ? { ...w, days: w.days.some((d) => d.date === dateStr) ? w.days : [...w.days, nextDay] } : w))
    await onSaveMonth({ ...base, weeks: nextWeeks }, `Added day ${dateStr} in ${month.name} W${selectedWeek}`)
    setSelectedDate(dateStr)
  }

  const handleSaveDay = async (nextDay: DayGoalNode, changeNote: string): Promise<void> => {
    const nextWeeks = month.weeks.map((w) => (w.week === selectedWeek ? { ...w, days: w.days.map((d) => (d.date === nextDay.date ? nextDay : d)) } : w))
    await onSaveMonth({ ...month, target, milestones, metrics, weeks: nextWeeks }, changeNote)
  }

  const jumpToToday = (): void => {
    if (!isCurrentMonth) { onJumpToday(); return }
    const sel = resolveDefaultSelection(month, todayIso)
    const w = month.weeks.find((x) => x.week === sel.week)
    if (w) selectWeek(w)
    if (sel.date) setSelectedDate(sel.date)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <section className="mg-card">
        <div className="mg-card-head">
          <div className="mg-card-head-main">
            <strong style={{ fontSize: 15, whiteSpace: 'nowrap', flexShrink: 0 }}>🗓️ {month.name} ({month.month}/12) Plan</strong>
            {!monthExpanded ? <span className="mg-collapsed-preview">{target || 'No month target yet'}</span> : null}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {monthExpanded && !readOnlyPlan ? (
              <button type="button" onClick={() => void onSaveMonth({ ...month, target, milestones, metrics }, `Updated ${month.name} target & milestones`)} className="btn btn-primary btn-sm">
                Save Month Plan
              </button>
            ) : null}
            <CollapseToggleBtn expanded={monthExpanded} onToggle={() => setMonthExpanded((v) => !v)} testId="mygoals-toggle-month" />
          </div>
        </div>

        {monthExpanded ? (
          <>
            <div className="mg-field">
              <span className="u-label">Selected Month Target</span>
              <textarea disabled={readOnlyPlan} rows={2} value={target} onChange={(e) => setTarget(e.target.value)} placeholder={`What to achieve in ${month.name}...`} className="u-input" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
              <EditableTagList title="Monthly Milestones" items={milestones} readOnly={readOnlyPlan} placeholder="Add milestone..." onChange={setMilestones} />
              <EditableTagList title="Target Metrics" items={metrics} readOnly={readOnlyPlan} placeholder="Add KPI/metric..." onChange={setMetrics} />
            </div>
            {month.comments.length ? <GoalCommentList comments={month.comments} /> : null}
          </>
        ) : null}

        <div className="mg-pill-row mg-pill-row-divider" style={{ paddingTop: 8 }}>
          <span className="u-label">Weeks</span>
          {month.weeks.map((w) => (
            <button key={w.week} type="button" onClick={() => selectWeek(w)} className={`mg-pill ${selectedWeek === w.week ? 'is-active' : ''}`}>
              W{w.week} ({w.days.length}d)
            </button>
          ))}
          {!readOnlyPlan ? (
            <button type="button" data-testid="mygoals-add-week" onClick={() => void handleAddWeek()} className="btn btn-secondary btn-sm">+ Week</button>
          ) : null}
        </div>
      </section>

      {weekNode ? (
        <section className="mg-card">
          <div className="mg-card-head">
            <div className="mg-card-head-main">
              <strong style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>📌 Week {weekNode.week}</strong>
              <span className="u-muted" style={{ fontSize: 12, whiteSpace: 'nowrap', flexShrink: 0 }}>{weekNode.startDate} → {weekNode.endDate}</span>
              {!weekExpanded ? <span className="mg-collapsed-preview">{weekTarget || weekTitle || 'No week target yet'}</span> : null}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {weekExpanded && !readOnlyPlan ? (
                <button type="button" onClick={() => void handleSaveWeek()} className="btn btn-secondary btn-sm">Save Week</button>
              ) : null}
              <CollapseToggleBtn expanded={weekExpanded} onToggle={() => setWeekExpanded((v) => !v)} testId="mygoals-toggle-week" />
            </div>
          </div>

          {weekExpanded ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <div className="mg-field">
                  <span className="u-label">Week Title</span>
                  <input disabled={readOnlyPlan} value={weekTitle} onChange={(e) => setWeekTitle(e.target.value)} placeholder="Week title..." className="u-input" />
                </div>
                <div className="mg-field">
                  <span className="u-label">Selected Week Target</span>
                  <input disabled={readOnlyPlan} value={weekTarget} onChange={(e) => setWeekTarget(e.target.value)} placeholder="Week target..." className="u-input" />
                </div>
              </div>
              <EditableTagList title="Week Deliverables" items={weekDeliverables} readOnly={readOnlyPlan} placeholder="Add deliverable..." onChange={setWeekDeliverables} />
            </>
          ) : null}

          <div className="mg-pill-row mg-pill-row-divider" style={{ paddingTop: 8 }}>
            <span className="u-label">Days</span>
            {weekNode.days.map((d) => {
              const res = resultsByDate[d.date]
              const meta = res ? RESULT_STATUS_META[res.status] : null
              const isToday = d.date === todayIso
              return (
                <button key={d.date} type="button" data-testid={`mygoals-day-pill-${d.date}`} onClick={() => setSelectedDate(d.date)} className={`mg-pill ${selectedDate === d.date ? 'is-active' : ''}`}>
                  <span className={meta ? meta.className.replace('mg-status--', 'mg-dot--') : 'mg-dot--pending'} style={{ width: 7, height: 7, borderRadius: '50%' }} />
                  <span>{d.date.slice(5)}</span>
                  {isToday ? <span className="mg-today-chip">Today</span> : null}
                  {typeof res?.score === 'number' ? <span style={{ fontSize: 11, opacity: 0.85 }}>{res.score}%</span> : null}
                </button>
              )
            })}
            {selectedDate !== todayIso ? (
              <button type="button" data-testid="mygoals-jump-today" onClick={jumpToToday} className="btn btn-secondary btn-sm">Today</button>
            ) : null}
            {!readOnlyPlan ? (
              <div style={{ display: 'flex', gap: 6, marginLeft: 'auto', alignItems: 'center' }}>
                <input type="date" value={newDayDate} onChange={(e) => setNewDayDate(e.target.value)} className="u-input" style={{ width: 145 }} />
                <button type="button" data-testid="mygoals-add-day" onClick={() => void createDay(newDayDate)} className="btn btn-secondary btn-sm">+ Add Day</button>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {dayNode ? (
        <>
          <div className="mg-trail" data-testid="mygoals-hierarchy-trail">
            <div className="mg-trail-step"><span className="u-label">{year} Year Target</span><span className="mg-trail-text">{yearTarget || '—'}</span></div>
            <div className="mg-trail-step"><span className="u-label">{month.name} Target</span><span className="mg-trail-text">{target || '—'}</span></div>
            <div className="mg-trail-step"><span className="u-label">Week {weekNode?.week} Target</span><span className="mg-trail-text">{weekTarget || '—'}</span></div>
            <div className="mg-trail-step"><span className="u-label">Day {dayNode.date} Target</span><span className="mg-trail-text">{dayNode.objective || dayNode.title || '—'}</span></div>
          </div>
          <MyGoalsDayDetail
            key={`${dayNode.date}-${month.month}`}
            day={dayNode}
            result={resultsByDate[dayNode.date]}
            systemMode={systemMode}
            readOnlyPlan={readOnlyPlan}
            onSaveDayPlan={handleSaveDay}
            onSaveResult={onSaveResult}
            onRunDelta={onRunDelta}
            onRunQueue={onRunQueue}
            onToggleTask={onToggleTask}
          />
        </>
      ) : !readOnlyPlan && isCurrentMonth ? (
        <section className="mg-card" style={{ alignItems: 'flex-start' }}>
          <span className="u-muted" style={{ fontSize: 13 }}>No plan created yet for today ({todayIso}).</span>
          <button type="button" data-testid="mygoals-create-today" onClick={() => void createDay(todayIso)} className="btn btn-primary btn-sm">+ Create Today&apos;s Plan ({todayIso})</button>
        </section>
      ) : null}
    </div>
  )
}
