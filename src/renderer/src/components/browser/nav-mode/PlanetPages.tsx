import React from 'react'
import { FACTS_SOURCE, type PlanetFacts } from '../../../../../shared/planet-facts'

const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 16, padding: '9px 0', fontSize: 13 }

/** The page for anything that is not written yet. */
export const ComingSoon = (): React.JSX.Element => <p className="slot-empty s-762df969" role="status">Coming soon</p>

/** What we can tell about the planet: its real numbers. */
export function PlanetStats({ facts }: { facts?: PlanetFacts }): React.JSX.Element {
  if (!facts) return <ComingSoon />
  return (
    <div>
      {facts.stats.map((r) => <div key={r.label} className="u-bb" style={row}><span className="s-ffc8b378">{r.label}</span><b>{r.value}</b></div>)}
      <p className="s-cc205e6f">Source: {FACTS_SOURCE.source}, {FACTS_SOURCE.asOf}.</p>
    </div>
  )
}
