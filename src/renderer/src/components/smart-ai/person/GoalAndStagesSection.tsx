import React from 'react'
import { primary } from './ui'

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
      <span className="u-label u-warn" style={{ letterSpacing: '.24em' }}>The goal</span>
      <div className="u-text" style={{ fontFamily: 'var(--font-title)', fontSize: 'clamp(20px, 2.4vw, 28px)', fontWeight: 600 }}>
        {goal.headline}
      </div>
      {goal.lines.length ? (
        <ol
          data-testid="goal-lines"
          className="u-sec" style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 8, fontSize: 15, lineHeight: 1.5 }}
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
            className={[(s.n === 1 ? 'u-accent-soft' : 'u-s2'), (s.n === 1 ? 'u-bd-accent' : 'u-bd')].filter(Boolean).join(' ')} style={{ padding: '10px 12px', borderRadius: 12, fontSize: 13 }}
          >
            <b className={[(s.n === 1 ? 'u-accent' : 'u-text')].filter(Boolean).join(' ')}>Stage {s.n}</b>
            <div className="u-muted" style={{ fontSize: 12, marginTop: 2 }}>{s.t || 'Target not set yet'}</div>
            <div className={[(s.n === 1 ? 'u-warn' : 'u-accent')].filter(Boolean).join(' ')} style={{ fontWeight: 600, fontSize: 11, marginTop: 4 }}>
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
