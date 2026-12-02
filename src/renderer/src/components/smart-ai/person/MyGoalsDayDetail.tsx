import React, { useState } from 'react'
import type { DayExecutionResult, DayGoalNode, DayPlanPoint, DayResultStatus } from '../../../../../shared/my-goals'
import type { SystemModeState } from '../../../../../shared/system-mode'
import { MyGoalsSystemSection } from './MyGoalsSystemSection'
import { EditableTagList, GoalCommentList, RESULT_STATUS_META } from './MyGoalsWidgets'

const PRIORITY_COLOR = { high: '#f87171', medium: '#fbbf24', low: '#9ca3af' } as const
const cleanPointText = (pt: DayPlanPoint): string =>
  pt.timeBlock && pt.text.startsWith(pt.timeBlock) ? pt.text.slice(pt.timeBlock.length).replace(/^[\s:–-]+/, '') : pt.text

/** Deepest level (Day) plan editor + immutable date-keyed Daily Result logger. */
export function MyGoalsDayDetail({
  day,
  result,
  systemMode,
  readOnlyPlan,
  onSaveDayPlan,
  onSaveResult,
  onRunDelta,
  onRunQueue,
  onToggleTask
}: {
  day: DayGoalNode
  result?: DayExecutionResult
  systemMode?: SystemModeState | null
  readOnlyPlan: boolean
  onSaveDayPlan: (nextDay: DayGoalNode, changeNote: string) => Promise<void>
  onSaveResult: (date: string, patch: Partial<Omit<DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>>) => Promise<void>
  onRunDelta?: () => Promise<void>
  onRunQueue?: () => Promise<void>
  onToggleTask?: (taskId: string, enabled: boolean) => Promise<void>
}): React.JSX.Element {
  const [title, setTitle] = useState(day.title)
  const [objective, setObjective] = useState(day.objective)
  const [points, setPoints] = useState<DayPlanPoint[]>(day.points)
  const [resources, setResources] = useState<string[]>(day.resources)
  const [newPoint, setNewPoint] = useState('')
  const [newTime, setNewTime] = useState('')
  const [newPriority, setNewPriority] = useState<'high' | 'medium' | 'low'>('medium')
  const [dayComment, setDayComment] = useState('')
  const [changeNote, setChangeNote] = useState(`Updated ${day.date} plan`)

  const [status, setStatus] = useState<DayResultStatus>(result?.status ?? 'pending')
  const [actualText, setActualText] = useState((result?.actualDonePoints ?? []).join('\n'))
  const [extraText, setExtraText] = useState((result?.extraWorkDone ?? []).join('\n'))
  const [blockersText, setBlockersText] = useState((result?.blockers ?? []).join('\n'))
  const [hoursSpent, setHoursSpent] = useState(String(result?.hoursSpent ?? ''))
  const [score, setScore] = useState(String(result?.score ?? ''))
  const [resultNote, setResultNote] = useState('')
  const [busy, setBusy] = useState(false)

  const addPoint = (): void => {
    if (!newPoint.trim()) return
    setPoints([...points, { id: `pt_${Date.now().toString(36)}`, text: newPoint.trim(), ...(newTime.trim() ? { timeBlock: newTime.trim() } : {}), priority: newPriority, done: false }])
    setNewPoint(''); setNewTime('')
  }

  const handleSavePlan = async (): Promise<void> => {
    setBusy(true)
    try {
      const nextComments = dayComment.trim()
        ? [...day.comments, { id: `c_${Date.now().toString(36)}`, at: new Date().toISOString(), author: 'user', text: dayComment.trim() }]
        : day.comments
      await onSaveDayPlan({ ...day, title, objective, points, resources, comments: nextComments }, changeNote)
      setDayComment('')
    } finally { setBusy(false) }
  }

  const handleSaveResult = async (): Promise<void> => {
    setBusy(true)
    try {
      const nextNotes = resultNote.trim()
        ? [...(result?.notes ?? []), { id: `n_${Date.now().toString(36)}`, at: new Date().toISOString(), author: 'user', text: resultNote.trim() }]
        : result?.notes
      const parsedScore = score.trim() ? Math.max(0, Math.min(100, Math.round(Number(score) || 0))) : undefined
      await onSaveResult(day.date, {
        status,
        actualDonePoints: actualText.split('\n').map((s) => s.trim()).filter(Boolean),
        extraWorkDone: extraText.split('\n').map((s) => s.trim()).filter(Boolean),
        blockers: blockersText.split('\n').map((s) => s.trim()).filter(Boolean),
        ...(hoursSpent.trim() ? { hoursSpent: Number(hoursSpent) || 0 } : {}),
        ...(parsedScore !== undefined ? { score: parsedScore } : {}),
        ...(nextNotes ? { notes: nextNotes } : {})
      })
      setResultNote('')
    } finally { setBusy(false) }
  }

  const statusMeta = RESULT_STATUS_META[status]

  return (
    <>
    <div data-testid={`mygoals-day-${day.date}`} className="mg-day-grid">
      <section className="mg-card">
        <div className="mg-card-head">
          <h4 style={{ margin: 0 }}>📅 Day Plan · {day.date}</h4>
          <span className="mg-badge" style={{ background: 'rgba(56,189,248,0.14)', color: '#38bdf8' }}>
            {points.filter((p) => p.done).length}/{points.length} done
          </span>
        </div>
        <div className="mg-field">
          <span className="u-label">Day Title</span>
          <input disabled={readOnlyPlan} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Day title" className="u-input" />
        </div>
        <div className="mg-field">
          <span className="u-label">Day Target / Objective</span>
          <textarea disabled={readOnlyPlan} rows={2} value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Detailed daily objective" className="u-input" />
        </div>
        <div className="mg-field">
          <span className="u-label">Time-Blocked Action Points</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {points.map((pt, idx) => (
              <div key={pt.id} className="mg-point">
                <input type="checkbox" disabled={readOnlyPlan} checked={Boolean(pt.done)} onChange={(e) => setPoints(points.map((x, i) => (i === idx ? { ...x, done: e.target.checked } : x)))} />
                {pt.timeBlock ? <span className="mg-badge" style={{ background: 'rgba(56,189,248,0.14)', color: '#38bdf8' }}>{pt.timeBlock}</span> : null}
                {pt.priority ? <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: PRIORITY_COLOR[pt.priority] }}>{pt.priority}</span> : null}
                <span className="u-text" style={{ flex: 1, textDecoration: pt.done ? 'line-through' : undefined, opacity: pt.done ? 0.65 : 1 }}>{cleanPointText(pt)}</span>
                {!readOnlyPlan ? (
                  <button type="button" onClick={() => setPoints(points.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: '0 4px' }} aria-label="Remove point">×</button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        {!readOnlyPlan ? (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <input value={newTime} onChange={(e) => setNewTime(e.target.value)} placeholder="09:00-11:00" style={{ width: 105 }} className="u-input" />
            <select value={newPriority} onChange={(e) => setNewPriority(e.target.value as 'high' | 'medium' | 'low')} className="u-input" style={{ width: 92 }}>
              <option value="high">High</option>
              <option value="medium">Med</option>
              <option value="low">Low</option>
            </select>
            <input value={newPoint} onChange={(e) => setNewPoint(e.target.value)} placeholder="Add task point..." style={{ flex: 1, minWidth: 150 }} className="u-input" />
            <button type="button" onClick={addPoint} className="btn btn-secondary btn-sm">+ Point</button>
          </div>
        ) : null}
        <EditableTagList title="Day Resources" items={resources} readOnly={readOnlyPlan} placeholder="Add doc, repo, or tool link..." onChange={setResources} />
        <GoalCommentList comments={day.comments} emptyText="No day plan comments yet." />
        {!readOnlyPlan ? (
          <>
            <input value={dayComment} onChange={(e) => setDayComment(e.target.value)} placeholder="Add day comment/note..." className="u-input" />
            <div style={{ display: 'flex', gap: 8 }}>
              <input value={changeNote} onChange={(e) => setChangeNote(e.target.value)} placeholder="Version change note" style={{ flex: 1 }} className="u-input" />
              <button type="button" disabled={busy} data-testid="mygoals-save-day-plan" onClick={() => void handleSavePlan()} className="btn btn-primary btn-sm">
                {busy ? 'Saving...' : 'Save Plan (New Version)'}
              </button>
            </div>
          </>
        ) : null}
      </section>

      <section className="mg-card" data-testid={`mygoals-result-${day.date}`}>
        <div className="mg-card-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h4 style={{ margin: 0 }}>✅ Day Result · {day.date}</h4>
            <span className="mg-badge" style={{ color: statusMeta.color, background: statusMeta.bg }}>{statusMeta.label}</span>
          </div>
          <small className="u-muted">Immutable · {result ? `v${result.planVersionAtTime} · ${result.updatedBy}` : 'Not logged yet'}</small>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 100px', gap: 8 }}>
          <div className="mg-field"><span className="u-label">Status</span><select value={status} onChange={(e) => setStatus(e.target.value as DayResultStatus)} className="u-input"><option value="pending">Pending</option><option value="partial">Partial</option><option value="completed">Completed</option><option value="exceeded">Exceeded</option><option value="missed">Missed</option></select></div>
          <div className="mg-field"><span className="u-label">Hours</span><input type="number" min={0} max={24} step={0.5} value={hoursSpent} onChange={(e) => setHoursSpent(e.target.value)} placeholder="8" className="u-input" /></div>
          <div className="mg-field"><span className="u-label">Score</span><input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} placeholder="0-100" className="u-input" /></div>
        </div>
        <div className="mg-field"><span className="u-label">Completed Points</span><textarea rows={3} value={actualText} onChange={(e) => setActualText(e.target.value)} placeholder="What was completed (one per line)..." className="u-input" /></div>
        <div className="mg-field"><span className="u-label">Extra Work Done</span><textarea rows={2} value={extraText} onChange={(e) => setExtraText(e.target.value)} placeholder="Extra work done beyond plan (one per line)..." className="u-input" /></div>
        <div className="mg-field"><span className="u-label">Blockers / Friction</span><textarea rows={2} value={blockersText} onChange={(e) => setBlockersText(e.target.value)} placeholder="Blockers or friction (one per line)..." className="u-input" /></div>
        <GoalCommentList comments={result?.notes ?? []} emptyText="No execution review notes yet." />
        <input value={resultNote} onChange={(e) => setResultNote(e.target.value)} placeholder="Review comment (user or agent)..." className="u-input" />
        <button type="button" disabled={busy} data-testid="mygoals-save-day-result" onClick={() => void handleSaveResult()} className="btn btn-primary btn-sm">
          {busy ? 'Saving...' : 'Save Day Result'}
        </button>
      </section>
    </div>
    {onRunDelta && onRunQueue ? <MyGoalsSystemSection date={day.date} state={systemMode ?? null} onRunDelta={onRunDelta} onRunQueue={onRunQueue} onToggleTask={onToggleTask} /> : null}
    </>
  )
}
