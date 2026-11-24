import React from 'react'
import { card, label, primary } from './ui'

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
      style={{
        ...card,
        borderColor: 'rgba(250,204,21,.3)',
        background: 'linear-gradient(180deg, rgba(250,204,21,.09), rgba(250,204,21,.02))'
      }}
      data-testid="dash-goal"
    >
      <span style={{ ...label, color: '#b8a24a', letterSpacing: '.24em' }}>The goal</span>
      <div style={{ fontSize: 'clamp(20px, 2.4vw, 28px)', fontWeight: 700, color: '#fdf3c4' }}>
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
            color: '#e9dfb0',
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
              background: s.n === 1 ? 'rgba(234,179,8,.15)' : 'rgba(0,0,0,.28)',
              border: s.n === 1 ? '1px solid rgba(234,179,8,.3)' : '1px solid rgba(255,255,255,.05)',
              fontSize: 13
            }}
          >
            <b style={{ color: s.n === 1 ? '#facc15' : '#ede9fe' }}>Stage {s.n}</b>
            <div style={{ color: '#9aa0b8', fontSize: 12, marginTop: 2 }}>{s.t || 'Target not set yet'}</div>
            <div style={{ color: s.n === 1 ? '#fde047' : '#a78bfa', fontWeight: 600, fontSize: 11, marginTop: 4 }}>
              {s.s}
            </div>
          </li>
        ))}
      </ol>
      <div>
        <button
          type="button"
          onClick={onSetStages}
          style={{ ...primary, background: 'rgba(255,255,255,.1)' }}
        >
          Set my stages and targets
        </button>
      </div>
    </section>
  )
}
