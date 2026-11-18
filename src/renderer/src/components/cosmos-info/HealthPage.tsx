import React from 'react'
import { healthPage } from '../../../../shared/cosmos-info'

/** Universe Health: vital signs, the diagnosis, how long it has to live, the possible endings and a calm word for humans. */
export function HealthPage(): React.JSX.Element {
  const h = healthPage()
  return (
    <div className="info-body" data-testid="info-health">
      <section className="info-section" aria-label="Vital signs">
        <h3><span aria-hidden="true">🩺</span> Vital signs</h3>
        <div className="info-vitals">
          {h.vitals.map((v) => (
            <div key={v.label} className="info-vital"><span className="info-vital-icon" aria-hidden="true">{v.icon}</span><div><small>{v.label}</small><b>{v.value}</b><p>{v.state}</p></div></div>
          ))}
        </div>
        <p className="info-diagnosis" data-testid="info-diagnosis"><b>Diagnosis:</b> {h.diagnosis}</p>
      </section>
      <section className="info-section" aria-label={h.forecastTitle}>
        <h3><span aria-hidden="true">⏳</span> {h.forecastTitle}</h3>
        <ol className="info-timeline">{h.forecast.map((f) => <li key={f.when}><b>{f.when}</b><span>{f.what}</span></li>)}</ol>
        <div className="info-endings">{h.endings.map((e) => <div key={e.name}><b>{e.name}</b><p>{e.text}</p></div>)}</div>
      </section>
      <section className="info-section info-closing" aria-label={h.closingTitle} data-testid="info-closing">
        <h3><span aria-hidden="true">🌍</span> {h.closingTitle}</h3>
        {h.closing.map((p) => <p key={p}>{p}</p>)}
      </section>
    </div>
  )
}
