import React, { useEffect, useState } from 'react'
import { createInitialMyGoalsDocument, type DayExecutionResult, type MonthGoalNode, type MyGoalsDocument } from '../../../../../shared/my-goals'
import type { SystemModeState } from '../../../../../shared/system-mode'
import { STAGES } from '../../../../../shared/person-home'
import { keyOf } from '../../../../../shared/person-pages'
import { goalFrom } from '../../../../../shared/profile-schema'
import type { PersonEntry } from '../../../../../shared/contracts/ipc'
import { GoalAndStagesSection } from './GoalAndStagesSection'
import { MyGoalsMonthWeekView } from './MyGoalsMonthWeekView'
import { CollapseToggleBtn, computeYearStats, EditableTagList, GoalCommentList, localTodayIso, monthCompletion } from './MyGoalsWidgets'

/** Hierarchical Year -> 12 Months -> Weeks -> Day MyGoals page with version history & immutable daily results. */
export function MyGoalsPage({
  personId,
  values,
  go
}: {
  personId: string
  values: Record<string, string>
  entries: PersonEntry[]
  go: (page: string) => void
}): React.JSX.Element {
  const todayIso = localTodayIso()
  const currentMonth = Number(todayIso.slice(5, 7))
  const [doc, setDoc] = useState<MyGoalsDocument>(() => createInitialMyGoalsDocument())
  const [sysMode, setSysMode] = useState<SystemModeState | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [viewVersion, setViewVersion] = useState<number>(1)
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth)
  const [yearExpanded, setYearExpanded] = useState(false)
  const [yearTarget, setYearTarget] = useState('')
  const [successCriteria, setSuccessCriteria] = useState<string[]>([])
  const [yearComment, setYearComment] = useState('')

  const syncFromEntry = (d: MyGoalsDocument, ver: number): void => {
    const entry = d.versions.find((v) => v.version === ver) ?? d.versions.at(-1)
    setYearTarget(entry?.plan.yearTarget ?? '')
    setSuccessCriteria(entry?.plan.successCriteria ?? [])
  }

  useEffect(() => {
    let active = true
    void window.api?.people?.getMyGoals?.(personId).then((res) => {
      if (!active || !res?.ok) return
      setDoc(res.value)
      setViewVersion(res.value.currentVersion)
      syncFromEntry(res.value, res.value.currentVersion)
      setLoaded(true)
    })
    void window.api?.people?.getSystemMode?.(personId).then((res) => { if (active && res?.ok) setSysMode(res.value) })
    return () => { active = false }
  }, [personId])

  const activeEntry = doc.versions.find((v) => v.version === viewVersion) ?? doc.versions.at(-1)!
  const readOnlyPlan = activeEntry.version !== doc.currentVersion
  const plan = activeEntry.plan
  const monthNode = plan.months.find((m) => m.month === selectedMonth) ?? plan.months[0]!
  const stats = computeYearStats(plan, doc.resultsByDate)

  const handleVersionChange = (nextVer: number): void => {
    setViewVersion(nextVer)
    syncFromEntry(doc, nextVer)
  }

  const saveFullPlan = async (nextPlan: typeof plan, changeNote: string): Promise<void> => {
    const res = await window.api?.people?.saveMyGoalsPlan?.(personId, nextPlan, changeNote)
    if (res?.ok) {
      setDoc(res.value)
      setViewVersion(res.value.currentVersion)
      syncFromEntry(res.value, res.value.currentVersion)
    }
  }

  const handleSaveYear = async (): Promise<void> => {
    const nextComments = yearComment.trim()
      ? [...plan.comments, { id: `yc_${Date.now().toString(36)}`, at: new Date().toISOString(), author: 'user', text: yearComment.trim() }]
      : plan.comments
    await saveFullPlan({ ...plan, yearTarget, successCriteria, comments: nextComments }, 'Updated Year Target & Criteria')
    setYearComment('')
  }

  const handleSaveMonth = async (nextMonth: MonthGoalNode, changeNote: string): Promise<void> => {
    const nextPlan = { ...plan, yearTarget, successCriteria, months: plan.months.map((m) => (m.month === nextMonth.month ? nextMonth : m)) }
    await saveFullPlan(nextPlan, changeNote)
  }

  const handleSaveResult = async (date: string, patch: Partial<Omit<DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>>): Promise<void> => {
    const res = await window.api?.people?.logMyGoalsResult?.(personId, date, patch)
    if (res?.ok) setDoc(res.value)
  }

  const handleRunDelta = async (): Promise<void> => {
    const res = await window.api?.people?.runSystemDeltaNow?.(personId)
    if (res?.ok) setSysMode(res.value)
  }

  const handleRunQueue = async (): Promise<void> => {
    const res = await window.api?.people?.runSystemQueueNow?.(personId)
    if (res?.ok) setSysMode(res.value)
  }

  const handleToggleTask = async (taskId: string, enabled: boolean): Promise<void> => {
    const res = await window.api?.people?.toggleSystemTask?.(personId, taskId, enabled)
    if (res?.ok) setSysMode(res.value)
  }

  const goal = goalFrom(values, personId)
  const stages = Array.from({ length: STAGES }, (_, i) => ({ n: i + 1, t: values[keyOf('stage', 'Target', i + 1)], s: values[keyOf('stage', 'Status', i + 1)] || 'Not started' }))

  return (
    <div data-testid="my-goals-page" className="mg-page">
      <GoalAndStagesSection personId={personId} goal={goal} stages={stages} defaultExpanded={false} onSetStages={() => go('targets')} />

      <section className="mg-card" data-testid="mygoals-version-bar">
        <div className="mg-card-head">
          <div className="mg-card-head-main">
            <strong style={{ fontSize: 15, whiteSpace: 'nowrap', flexShrink: 0 }}>🧭 {plan.year} Master Roadmap</strong>
            <span className="mg-badge" style={{ background: readOnlyPlan ? 'rgba(251,191,36,0.16)' : 'rgba(51,230,161,0.16)', color: readOnlyPlan ? '#fbbf24' : '#33e6a1', flexShrink: 0 }}>
              {readOnlyPlan ? `v${activeEntry.version} · Historical` : `v${activeEntry.version} · Active`}
            </span>
            {!yearExpanded ? (
              <span className="mg-collapsed-preview">
                {stats.monthsPlanned}/12m · {stats.daysCompleted}/{stats.daysPlanned}d · {yearTarget || 'No year target yet'}
              </span>
            ) : null}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {yearExpanded ? (
              <select data-testid="mygoals-version-select" value={viewVersion} onChange={(e) => handleVersionChange(Number(e.target.value))} className="u-input" style={{ width: 'auto', minWidth: 240, maxWidth: '100%' }}>
                {[...doc.versions].reverse().map((v) => (
                  <option key={v.version} value={v.version}>
                    v{v.version} · {new Date(v.createdAt).toLocaleDateString()} · {v.author} — {v.changeNote}
                  </option>
                ))}
              </select>
            ) : null}
            <CollapseToggleBtn expanded={yearExpanded} onToggle={() => setYearExpanded((v) => !v)} testId="mygoals-toggle-year" />
          </div>
        </div>

        {yearExpanded ? (
          <>
            <div className="mg-kpi-grid">
              {[
                { label: 'Months Planned', val: `${stats.monthsPlanned}/12`, color: '#38bdf8' },
                { label: 'Days Planned', val: String(stats.daysPlanned), color: '#f0f3f6' },
                { label: 'Days Completed', val: String(stats.daysCompleted), color: '#33e6a1' },
                { label: 'Avg Day Score', val: stats.avgScore !== null ? `${stats.avgScore}/100` : '—', color: '#fbbf24' },
                { label: 'Hours Logged', val: `${stats.totalHours}h`, color: '#a78bfa' }
              ].map((k) => (
                <div key={k.label} className="mg-kpi">
                  <span className="u-label">{k.label}</span>
                  <span className="mg-kpi-val" style={{ color: k.color }}>{k.val}</span>
                </div>
              ))}
            </div>

            {readOnlyPlan ? <div className="u-warn" style={{ fontSize: 12 }}>Viewing historical v{activeEntry.version}. Switch to v{doc.currentVersion} to edit future plans.</div> : null}

            <div className="mg-field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="u-label">Full {plan.year} Year Target</span>
                {!readOnlyPlan ? (
                  <button type="button" data-testid="mygoals-save-year" onClick={() => void handleSaveYear()} className="btn btn-primary btn-sm">
                    Save Year Target
                  </button>
                ) : null}
              </div>
              <textarea disabled={readOnlyPlan} rows={2} value={yearTarget} onChange={(e) => setYearTarget(e.target.value)} placeholder={`Full ${plan.year} Year Target...`} className="u-input" />
            </div>

            <EditableTagList title="Year Success Criteria" items={successCriteria} readOnly={readOnlyPlan} placeholder="Add measurable annual success criterion..." onChange={setSuccessCriteria} />

            {plan.comments.length > 0 || !readOnlyPlan ? (
              <div className="mg-field">
                <span className="u-label">Year Notes & Comments</span>
                <GoalCommentList comments={plan.comments} />
                {!readOnlyPlan ? (
                  <input value={yearComment} onChange={(e) => setYearComment(e.target.value)} placeholder="Add year-level note (saved with Year Target)..." className="u-input" />
                ) : null}
              </div>
            ) : null}

            <div className="mg-field">
              <span className="u-label">12-Month Breakdown</span>
              <div className="mg-month-grid">
                {plan.months.map((m) => {
                  const selected = selectedMonth === m.month
                  const comp = monthCompletion(m, doc.resultsByDate)
                  const hasPlan = Boolean(m.target.trim() || m.weeks.length > 0)
                  return (
                    <button
                      key={m.month}
                      type="button"
                      data-testid={`mygoals-month-${m.month}`}
                      onClick={() => setSelectedMonth(m.month)}
                      className={`mg-month-btn ${selected ? 'is-active' : ''}`}
                      title={m.target || m.name}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 12.5, fontWeight: 600 }}>
                        <span>M{m.month} · {m.name.slice(0, 3)}</span>
                        <span style={{ color: comp.done > 0 ? '#33e6a1' : hasPlan ? '#38bdf8' : '#6b7280', fontSize: 11 }}>
                          {comp.total > 0 ? `${comp.done}/${comp.total}d` : hasPlan ? `${m.weeks.length}w` : '·'}
                        </span>
                      </div>
                      <span className="mg-month-preview">{m.target || 'No target yet'}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        ) : null}
      </section>

      <MyGoalsMonthWeekView
        key={`${monthNode.month}-v${activeEntry.version}-${loaded ? '1' : '0'}`}
        year={plan.year}
        yearTarget={yearTarget}
        month={monthNode}
        todayIso={todayIso}
        resultsByDate={doc.resultsByDate}
        systemMode={sysMode}
        readOnlyPlan={readOnlyPlan}
        onJumpToday={() => setSelectedMonth(currentMonth)}
        onSaveMonth={handleSaveMonth}
        onSaveResult={handleSaveResult}
        onRunDelta={handleRunDelta}
        onRunQueue={handleRunQueue}
        onToggleTask={handleToggleTask}
      />
    </div>
  )
}
