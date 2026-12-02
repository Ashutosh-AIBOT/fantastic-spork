import React, { useState } from 'react'
import { GOAL_HEADLINE, GOAL_LINES } from '../../../../../shared/profile-schema'
import { CollapseToggleBtn } from './MyGoalsWidgets'
import { usePersonStore } from './use-person-data'

export interface GoalAndStagesSectionProps {
  personId?: string
  goal: { headline: string; lines: readonly string[] }
  stages: Array<{ n: number; t?: string; s: string }>
  onSetStages: () => void
  defaultExpanded?: boolean
}

/** The Goal & 5 Stages to Top 1 visual progression section with inline Life Goal editing. */
export function GoalAndStagesSection({
  personId,
  goal,
  stages,
  onSetStages,
  defaultExpanded = true
}: GoalAndStagesSectionProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [editing, setEditing] = useState(false)
  const [headline, setHeadline] = useState(goal.headline)
  const [linesText, setLinesText] = useState(goal.lines.join('\n'))
  const [saving, setSaving] = useState(false)

  const currentStage =
    stages.find((st) => /current|in progress|active/i.test(st.s))?.n ??
    stages.find((st) => !/done|complete/i.test(st.s))?.n ??
    1
  const currentStageObj = stages.find((st) => st.n === currentStage)

  const saveGoal = async (): Promise<void> => {
    if (!personId) return
    setSaving(true)
    try {
      const store = usePersonStore.getState()
      await Promise.all([store.set(personId, GOAL_HEADLINE, headline.trim()), store.set(personId, GOAL_LINES, linesText.trim())])
      setEditing(false)
    } finally { setSaving(false) }
  }

  return (
    <section className="card s-0fb21597" data-tint="gold" data-testid="dash-goal" style={{ width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box', overflow: 'hidden' }}>
      <div className="mg-card-head">
        <div className="mg-card-head-main">
          <span className="u-label u-warn s-70322fa9" style={{ flexShrink: 0 }}>The goal</span>
          <span className="mg-badge" style={{ background: 'rgba(235,118,66,0.16)', color: 'var(--accent)', flexShrink: 0 }}>
            Stage {currentStage} · {currentStageObj?.s || 'On track'}
          </span>
          {!expanded ? <span className="mg-collapsed-preview">{goal.headline}</span> : null}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {expanded && personId && !editing ? (
            <button type="button" onClick={() => { setHeadline(goal.headline); setLinesText(goal.lines.join('\n')); setEditing(true) }} className="btn btn-secondary btn-sm">
              Edit Life Goal
            </button>
          ) : null}
          <CollapseToggleBtn expanded={expanded} onToggle={() => setExpanded((v) => !v)} testId="mygoals-toggle-goal" />
        </div>
      </div>

      {expanded ? (
        <>
          {editing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <textarea rows={2} value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Life goal headline..." className="u-input" />
              <textarea rows={3} value={linesText} onChange={(e) => setLinesText(e.target.value)} placeholder="Supporting lines (one per row)..." className="u-input" />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" disabled={saving} onClick={() => void saveGoal()} className="btn btn-primary btn-sm">{saving ? 'Saving...' : 'Save Life Goal'}</button>
                <button type="button" onClick={() => setEditing(false)} className="btn btn-secondary btn-sm">Cancel</button>
              </div>
            </div>
          ) : (
            <>
              <div className="u-text s-98393e8e">{goal.headline}</div>
              {goal.lines.length ? (
                <ol data-testid="goal-lines" className="u-sec s-3caeb9fa">
                  {goal.lines.map((l) => <li key={l}>{l}</li>)}
                </ol>
              ) : null}
            </>
          )}

          <ol className="s-810ef3e7">
            {stages.map((s) => {
              const isCurrent = s.n === currentStage
              return (
                <li key={s.n} className="option-card s-a5418807" aria-selected={isCurrent}>
                  <b className={isCurrent ? 'u-accent' : 'u-text'}>Stage {s.n}</b>
                  <div className="u-muted s-25c10911">{s.t || 'Target not set yet'}</div>
                  <div className={isCurrent ? 'u-warn' : 'u-accent'} style={{ fontWeight: 600, fontSize: 11, marginTop: 4 }}>{s.s}</div>
                </li>
              )
            })}
          </ol>
          <div>
            <button type="button" onClick={onSetStages} className="u-primary">Set my stages and targets</button>
          </div>
        </>
      ) : null}
    </section>
  )
}
