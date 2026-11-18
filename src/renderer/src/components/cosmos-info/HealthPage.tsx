import React from 'react'
import { healthPage } from '../../../../shared/cosmos-info'

const TAG: Record<string, string> = { 'Most likely': 'is-likely', Expected: 'is-likely', Certain: 'is-likely' }

/** Health of a place on the path: the verdict in plain words, vital signs, the long forecast, the possible fates and a calm closing word. */
export function HealthPage({ scope }: { scope: string }): React.JSX.Element {
  const h = healthPage(scope)
  return (
    <div className="info-body" data-testid="info-health">
      <div className="info-status" data-testid="info-status"><span className="info-dot" aria-hidden="true" /><div><small>Overall status</small><b>{h.status.label}</b></div><p>{h.status.note}</p></div>
      <p className="info-plain" data-testid="info-plain">{h.plain}</p>
      <section id="info-vitals" className="info-section" aria-label="Vital signs">
        <h3>Vital signs</h3>
        <div className="info-vitals">
          {h.vitals.map((v) => <div key={v.label} className="info-vital"><small>{v.label}</small><b>{v.value}</b><p>{v.state}</p></div>)}
        </div>
        <p className="info-diagnosis" data-testid="info-diagnosis"><b>Diagnosis.</b> {h.diagnosis}</p>
      </section>
      <section id="info-forecast" className="info-section" aria-label={h.forecastTitle}>
        <h3>{h.forecastTitle}</h3>
        <ol className="info-timeline">{h.forecast.map((f) => <li key={f.when}><b>{f.when}</b><span>{f.what}</span></li>)}</ol>
      </section>
      <section id="info-endings" className="info-section" aria-label="Possible fates">
        <h3>Possible fates</h3>
        <div className="info-endings">{h.endings.map((e) => <div key={e.name}><span className={`info-tag ${TAG[e.likelihood.split(',')[0] ?? ''] ?? ''}`}>{e.likelihood}</span><b>{e.name}</b><p>{e.text}</p></div>)}</div>
      </section>
      <section id="info-closing" className="info-section info-closing" aria-label={h.closingTitle} data-testid="info-closing">
        <h3>{h.closingTitle}</h3>
        {h.closing.map((p) => <p key={p}>{p}</p>)}
      </section>
    </div>
  )
}
