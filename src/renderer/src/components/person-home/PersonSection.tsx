import React from 'react'
import type { Fact, Field, Section } from '../../../../shared/person-home'

const muted = '#8b8fa8'
const show = (v: Fact): React.JSX.Element => (v === null || v === '' ? <span style={{ color: '#6b6f85', fontStyle: 'italic' }}>Not provided yet</span> : <span>{String(v)}</span>)
const rows = (fields: Field[]): React.JSX.Element => (
  <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px 28px' }}>
    {fields.map((x) => <div key={x.label} style={{ minWidth: 0 }}><dt style={{ fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase', color: muted, marginBottom: 4 }}>{x.label}</dt><dd style={{ margin: 0, fontSize: 15, overflowWrap: 'anywhere' }}>{show(x.value)}</dd></div>)}
  </dl>
)

/** One section of a person's Home page: a card with its fields and, where it has them, its items (profiles, turning points, income streams). */
export function PersonSection({ s, n }: { s: Section; n: number }): React.JSX.Element {
  return (
    <section id={`person-${s.id}`} data-testid={`person-section-${s.id}`} style={{ padding: '22px 26px', borderRadius: 16, border: '1px solid rgba(167,139,250,.16)', background: 'linear-gradient(180deg, rgba(255,255,255,.045), rgba(255,255,255,.02))', display: 'grid', gap: 16, scrollMarginTop: 16 }}>
      <header>
        <h3 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}><span style={{ color: '#a78bfa', marginRight: 10, fontVariantNumeric: 'tabular-nums' }}>{String(n).padStart(2, '0')}</span>{s.title}</h3>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: muted }}>{s.intro}</p>
      </header>
      {s.fields.length > 0 ? rows(s.fields) : null}
      {s.items.length > 0 ? (
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
          {s.items.map((it) => <div key={it.title} style={{ padding: '14px 16px', borderRadius: 12, border: '1px dashed rgba(255,255,255,.14)', display: 'grid', gap: 12 }}><b style={{ fontSize: 13, color: '#c4b5fd' }}>{it.title}</b>{rows(it.fields)}</div>)}
        </div>
      ) : s.empty ? <p style={{ margin: 0, fontSize: 14, fontStyle: 'italic', color: '#6b6f85' }}>{s.empty}</p> : null}
    </section>
  )
}
