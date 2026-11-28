import React from 'react'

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
  const currentStage =
    stages.find((st) => /current|in progress|active/i.test(st.s))?.n ??
    stages.find((st) => !/done|complete/i.test(st.s))?.n ??
    1
  return (
    <section
      className="card s-0fb21597"
      data-tint="gold"
      data-testid="dash-goal"
    >
      <span className="u-label u-warn s-70322fa9">The goal</span>
      <div className="u-text s-98393e8e">
        {goal.headline}
      </div>
      {goal.lines.length ? (
        <ol
          data-testid="goal-lines"
          className="u-sec s-3caeb9fa"
        >
          {goal.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ol>
      ) : null}

      {/* 5 Stages to Top 1 */}
      <ol
        className="s-810ef3e7"
      >
        {stages.map((s) => {
          const isCurrent = s.n === currentStage
          return (
          <li
            key={s.n}
            className="option-card s-a5418807"
            aria-selected={isCurrent}
          >
            <b className={isCurrent ? 'u-accent' : 'u-text'}>Stage {s.n}</b>
            <div className="u-muted s-25c10911">{s.t || 'Target not set yet'}</div>
            <div className={isCurrent ? 'u-warn' : 'u-accent'} style={{ fontWeight: 600, fontSize: 11, marginTop: 4 }}>
              {s.s}
            </div>
          </li>
          )
        })}
      </ol>
      <div>
        <button
          type="button"
          onClick={onSetStages}
          className="u-primary"
        >
          Set my stages and targets
        </button>
      </div>
    </section>
  )
}
