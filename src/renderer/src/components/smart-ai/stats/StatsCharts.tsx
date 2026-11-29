import React from 'react'

/** Stacked bars, one per day (oldest left); each part is a token colour, a label says what it is. Pure SVG, no library. */
export function DayBars({ days, parts, label }: { days: Array<{ day: string; values: number[] }>; parts: Array<{ name: string; tone: string }>; label: string }): React.JSX.Element {
  const max = Math.max(1, ...days.map((d) => d.values.reduce((a, b) => a + b, 0)))
  const w = 100 / days.length
  return (
    <figure className="xs-chart" aria-label={label}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={label}>
        {days.map((d, i) => {
          let y = 40
          return d.values.map((v, k) => {
            const h = (v / max) * 38
            y -= h
            return h > 0 ? <rect key={`${d.day}${k}`} x={i * w + w * 0.15} y={y} width={w * 0.7} height={h} className={`xs-${parts[k]!.tone}`}><title>{`${d.day}: ${v} ${parts[k]!.name}`}</title></rect> : null
          })
        })}
      </svg>
      <figcaption className="xs-legend">{parts.map((p) => <span key={p.name}><i className={`xs-dot xs-${p.tone}`} />{p.name}</span>)}<span className="u-muted">{days[0]?.day} → {days.at(-1)?.day}</span></figcaption>
    </figure>
  )
}

/** One labelled horizontal bar per row, with its number. */
export function RowBars({ rows, empty }: { rows: Array<{ name: string; value: number }>; empty: string }): React.JSX.Element {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (!rows.some((r) => r.value)) return <p className="u-muted">{empty}</p>
  return (
    <div className="xs-rows">
      {rows.map((r) => <div key={r.name} className="xs-row"><span>{r.name}</span><span className="xs-track"><span className="xs-fill" style={{ '--xs-w': `${(r.value / max) * 100}%` } as React.CSSProperties} /></span><b>{r.value}</b></div>)}
    </div>
  )
}

export function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }): React.JSX.Element {
  return <div className="xs-kpi" title={hint}><span className="xs-kpi-v">{value}</span><span className="u-muted">{label}</span></div>
}
