import React from 'react'
import { label, primary } from './ui'

export interface GoalAndStagesSectionProps {
  goal: { headline: string; lines: readonly string[] }
  stages: Array<{ n: number; t?: string; s: string }>
  onSetStages: () => void
}

/** The Goal & 5 Stages to Top 1 visual progression section. */
export function GoalAndStagesSection({
  goal,
  stages,
  onSetStages
}: GoalAndStagesSectionProps): React.JSX.Element {
  return (
    <section
      className="card"
      data-tint="gold"
      style={{ display: 'grid', gap: 14, minWidth: 0 }}
      data-testid="dash-goal"
    >
      <span style={{ ...label, color: 'var(--warning)', letterSpacing: '.24em' }}>The goal</span>
      <div style={{ fontFamily: 'var(--font-title)', fontSize: 'clamp(20px, 2.4vw, 28px)', fontWeight: 600, color: 'var(--text)' }}>
        {goal.headline}
      </div>
      {goal.lines.length ? (
        <ol
          data-testid="goal-lines"
          style={{
            margin: 0,
            paddingLeft: 22,
            display: 'grid',
            gap: 8,
            color: 'var(--text-secondary)',
            fontSize: 15,
            lineHeight: 1.5
          }}
        >
          {goal.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ol>
      ) : null}

      {/* 5 Stages to Top 1 */}
      <ol
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'grid',
          gap: 10,
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))'
        }}
      >
        {stages.map((s) => (
          <li
            key={s.n}
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              background: s.n === 1 ? 'var(--accent-soft)' : 'var(--surface-2)',
              border: s.n === 1 ? '1px solid var(--accent)' : '1px solid var(--border)',
              fontSize: 13
            }}
          >
            <b style={{ color: s.n === 1 ? 'var(--accent-text)' : 'var(--text)' }}>Stage {s.n}</b>
            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 2 }}>{s.t || 'Target not set yet'}</div>
            <div style={{ color: s.n === 1 ? 'var(--warning)' : 'var(--accent-text)', fontWeight: 600, fontSize: 11, marginTop: 4 }}>
              {s.s}
            </div>
          </li>
        ))}
      </ol>
      <div>
        <button
          type="button"
          onClick={onSetStages}
          style={primary}
        >
          Set my stages and targets
        </button>
      </div>
    </section>
  )
}
