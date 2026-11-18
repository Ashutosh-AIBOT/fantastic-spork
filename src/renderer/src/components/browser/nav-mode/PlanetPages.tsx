import React from 'react'
import { FACTS_SOURCE, type PlanetFacts, type PlanetGrowth } from '../../../../../shared/planet-facts'

const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 16, padding: '9px 0', borderBottom: '1px solid rgba(255,255,255,0.07)', fontSize: 13 }
const none = (text: string): React.JSX.Element => <p className="slot-empty" role="status">{text}</p>
const Rows = ({ rows }: { rows: Array<{ label?: string; name?: string; value: string }> }): React.JSX.Element => (
  <div>{rows.map((r) => <div key={r.label ?? r.name} style={row}><span style={{ opacity: 0.7 }}>{r.label ?? r.name}</span><b>{r.value}</b></div>)}</div>
)

export function PlanetStats({ facts }: { facts?: PlanetFacts }): React.JSX.Element {
  return facts ? <Rows rows={facts.stats} /> : none('No data yet for this planet.')
}

export function PlanetPeople({ facts }: { facts?: PlanetFacts }): React.JSX.Element {
  const p = facts?.people
  if (!p) return none('No data yet for this planet.')
  return (
    <div>
      <p style={{ fontSize: 14 }}>{p.summary}</p>
      {p.headline.length > 0 ? <Rows rows={p.headline} /> : null}
      {p.top.length > 0 ? <><h5 style={{ margin: '16px 0 4px' }}>{p.topTitle ?? 'Top'}</h5><Rows rows={p.top} /></> : null}
    </div>
  )
}

function Bars({ g }: { g: PlanetGrowth }): React.JSX.Element {
  const max = Math.max(...g.series.map((s) => s.value))
  return (
    <div role="img" aria-label={g.title} style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 170, marginTop: 12 }}>
      {g.series.map((s) => (
        <div key={s.year} title={`${s.year}: ${s.value} ${g.unit}${s.projected ? ' (projected)' : ''}`} style={{ flex: 1, textAlign: 'center', fontSize: 11 }}>
          <div style={{ opacity: 0.8 }}>{s.value}</div>
          <div style={{ height: `${Math.round((s.value / max) * 120)}px`, background: s.projected ? 'repeating-linear-gradient(45deg,#4b6cb7,#4b6cb7 4px,#2c3e72 4px,#2c3e72 8px)' : '#4b6cb7', borderRadius: '4px 4px 0 0' }} />
          <div style={{ opacity: 0.6 }}>{s.year}</div>
        </div>
      ))}
    </div>
  )
}

export function PlanetGrowthPage({ facts }: { facts?: PlanetFacts }): React.JSX.Element {
  const g = facts?.growth
  if (!g) return none('No data yet for this planet.')
  return <div><h5 style={{ margin: 0 }}>{g.title}</h5><Bars g={g} />{g.note ? <p style={{ fontSize: 12, opacity: 0.7, marginTop: 14 }}>{g.note}</p> : null}</div>
}

export const SourceNote = (): React.JSX.Element => <p style={{ fontSize: 11, opacity: 0.5, marginTop: 18 }}>Source: {FACTS_SOURCE.source}, {FACTS_SOURCE.asOf}.</p>
