import React from 'react'
import { aboutPage } from '../../../../shared/cosmos-info'

/** Cosmos / Universe: what the universe is, the Big Bang, expansion, the galaxies we know and our address. Text comes from shared/cosmos-info.json. */
export function AboutPage(): React.JSX.Element {
  const page = aboutPage()
  return (
    <div className="info-body" data-testid="info-about">
      {page.sections.map((s) => (
        <section key={s.id} className="info-section" aria-labelledby={`info-${s.id}`}>
          <h3 id={`info-${s.id}`}><span aria-hidden="true">{s.icon}</span> {s.title}</h3>
          {s.paragraphs.map((p) => <p key={p}>{p}</p>)}
          {s.facts ? <dl className="info-facts">{s.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl> : null}
          {s.table ? <ul className="info-galaxies">{s.table.map((r) => <li key={r.name}><b>{r.name}</b><span>{r.note}</span></li>)}</ul> : null}
        </section>
      ))}
    </div>
  )
}
