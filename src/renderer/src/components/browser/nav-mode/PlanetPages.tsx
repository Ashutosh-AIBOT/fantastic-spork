import React from 'react'
import { FACTS_SOURCE, type PlanetFacts } from '../../../../../shared/planet-facts'

const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 16, padding: '9px 0', borderBottom: '1px solid rgba(255,255,255,0.07)', fontSize: 13 }

/** The page for anything that is not written yet. */
export const ComingSoon = (): React.JSX.Element => <p className="slot-empty" role="status" style={{ fontSize: 15, padding: '28px 0', textAlign: 'center' }}>Coming soon</p>

/** What we can tell about the planet: its real numbers. */
export function PlanetStats({ facts }: { facts?: PlanetFacts }): React.JSX.Element {
  if (!facts) return <ComingSoon />
  return (
    <div>
      {facts.stats.map((r) => <div key={r.label} style={row}><span style={{ opacity: 0.7 }}>{r.label}</span><b>{r.value}</b></div>)}
      <p style={{ fontSize: 11, opacity: 0.5, marginTop: 18 }}>Source: {FACTS_SOURCE.source}, {FACTS_SOURCE.asOf}.</p>
    </div>
  )
}
