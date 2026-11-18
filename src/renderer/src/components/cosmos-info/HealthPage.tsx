import React from 'react'
import { healthPage } from '../../../../shared/cosmos-info'

const TAG: Record<string, string> = { 'Most likely': 'is-likely', 'Not supported by data': 'is-no', 'Not expected': 'is-no', Speculative: 'is-maybe' }

/** Universe Health: status, vital signs, how long it has to live, the possible endings and a calm word for humans. */
export function HealthPage({ scope }: { scope: string }): React.JSX.Element {
  const h = healthPage(scope)
  return (
    <div className="info-body" data-testid="info-health">
      <div className="info-status" data-testid="info-status"><span className="info-pulse" aria-hidden="true" /><div><small>Overall status</small><b>{h.status.label}</b></div><p>{h.status.note}</p></div>
      <section id="info-vitals" className="info-section" aria-label="Vital signs">
        <h3><span className="info-icon" aria-hidden="true">🩺</span>Vital signs</h3>
        <div className="info-vitals">
          {h.vitals.map((v) => <div key={v.label} className="info-vital"><span className="info-vital-icon" aria-hidden="true">{v.icon}</span><div><small>{v.label}</small><b>{v.value}</b><p>{v.state}</p></div></div>)}
        </div>
        <p className="info-diagnosis" data-testid="info-diagnosis"><b>Diagnosis:</b> {h.diagnosis}</p>
      </section>
      <section id="info-forecast" className="info-section" aria-label={h.forecastTitle}>
        <h3><span className="info-icon" aria-hidden="true">⏳</span>{h.forecastTitle}</h3>
        <ol className="info-timeline">{h.forecast.map((f) => <li key={f.when}><b>{f.when}</b><span>{f.what}</span></li>)}</ol>
      </section>
      <section id="info-endings" className="info-section" aria-label="Possible endings">
        <h3><span className="info-icon" aria-hidden="true">🔚</span>Possible endings</h3>
        <div className="info-endings">{h.endings.map((e) => <div key={e.name}><span className={`info-tag ${TAG[e.likelihood] ?? ''}`}>{e.likelihood}</span><b>{e.name}</b><p>{e.text}</p></div>)}</div>
      </section>
      <section id="info-closing" className="info-section info-closing" aria-label={h.closingTitle} data-testid="info-closing">
        <h3><span className="info-icon" aria-hidden="true">🌍</span>{h.closingTitle}</h3>
        {h.closing.map((p) => <p key={p}>{p}</p>)}
      </section>
    </div>
  )
}
