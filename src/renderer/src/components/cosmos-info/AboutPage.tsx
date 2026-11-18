import React from 'react'
import { aboutPage } from '../../../../shared/cosmos-info'

const TONES = ['#6366f1', '#22d3ee', '#a78bfa']

/** Cosmos / Universe: what the universe is, the Big Bang, expansion, the galaxies we know and our address. Text comes from shared/cosmos-info.json. */
export function AboutPage({ scope }: { scope: string }): React.JSX.Element {
  const page = aboutPage(scope)
  return (
    <div className="info-body" data-testid="info-about">
      <div className="info-highlights" aria-label="Key numbers">
        {page.highlights.map((h) => <div key={h.label} className="info-highlight"><b>{h.value}</b><span>{h.label}</span></div>)}
      </div>
      {page.sections.map((s) => (
        <section key={s.id} id={`info-${s.id}`} className="info-section" aria-labelledby={`info-${s.id}-h`}>
          <h3 id={`info-${s.id}-h`}><span className="info-icon" aria-hidden="true">{s.icon}</span>{s.title}</h3>
          {s.paragraphs.map((p) => <p key={p}>{p}</p>)}
          {s.composition ? (
            <div className="info-composition" role="img" aria-label={s.composition.map((c) => `${c.label} ${c.percent}%`).join(', ')} data-testid="info-composition">
              <div className="info-bar">{s.composition.map((c, i) => <span key={c.label} style={{ width: `${c.percent}%`, background: TONES[i % TONES.length] }} title={`${c.label} ${c.percent}%`} />)}</div>
              <ul>{s.composition.map((c, i) => <li key={c.label}><i style={{ background: TONES[i % TONES.length] }} /><b>{c.percent}%</b> {c.label}</li>)}</ul>
            </div>
          ) : null}
          {s.facts ? <dl className="info-facts">{s.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl> : null}
          {s.table ? <ul className="info-galaxies">{s.table.map((r) => <li key={r.name}><b>{r.name}</b><span>{r.note}</span></li>)}</ul> : null}
        </section>
      ))}
    </div>
  )
}
