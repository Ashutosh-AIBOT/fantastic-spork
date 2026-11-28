import React from 'react'
import { aboutPage } from '../../../../shared/cosmos-info'

const TONES = ['var(--text)', 'var(--text-muted)', 'var(--border-strong)']

/** About a place on the path (the universe, a galaxy, a spiral arm, a star system or a planet): a short summary, key numbers, then the sections. Text comes from shared/cosmos-info.json. */
export function AboutPage({ scope }: { scope: string }): React.JSX.Element {
  const page = aboutPage(scope)
  return (
    <div className="info-body" data-testid="info-about">
      <section className="info-summary" aria-label="In short" data-testid="info-summary">
        <h3>In short</h3>
        <ul>{page.summary.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
      <div className="info-highlights" aria-label="Key numbers">
        {page.highlights.map((h) => <div key={h.label} className="info-highlight"><b>{h.value}</b><span>{h.label}</span></div>)}
      </div>
      {page.sections.map((s) => (
        <section key={s.id} id={`info-${s.id}`} className="info-section" aria-labelledby={`info-${s.id}-h`}>
          <h3 id={`info-${s.id}-h`}>{s.title}</h3>
          {s.paragraphs.map((p) => <p key={p}>{p}</p>)}
          {s.composition ? (
            <div className="info-composition" role="img" aria-label={s.composition.map((c) => `${c.label} ${c.percent}%`).join(', ')} data-testid="info-composition">
              <div className="info-bar">{s.composition.map((c, i) => <span key={c.label} className="u-dyn-bg" style={{ width: `${c.percent}%`, '--dyn-bg': TONES[i % TONES.length] }} title={`${c.label} ${c.percent}%`} />)}</div>
              <ul>{s.composition.map((c, i) => <li key={c.label}><i className="u-dyn-bg" style={{ '--dyn-bg': TONES[i % TONES.length] }} /><b>{c.percent}%</b> {c.label}</li>)}</ul>
            </div>
          ) : null}
          {s.facts ? <dl className="info-facts">{s.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl> : null}
          {s.table ? <ul className="info-galaxies">{s.table.map((r) => <li key={r.name}><b>{r.name}</b><span>{r.note}</span></li>)}</ul> : null}
        </section>
      ))}
      <p className="info-sources" data-testid="info-sources">Sources: {page.sources}.</p>
    </div>
  )
}
