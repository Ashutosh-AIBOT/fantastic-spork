import React from 'react'
import { keyOf, type PageDef, type SectionDef } from '../../../../../shared/person-pages'
import { Answer } from './Answer'
import { card } from './ui'

const grid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px 28px' }

/** The sections of a page as cards of answers, and the repeated blocks (like the 7 profiles) after them. */
export function Fields({ personId, page, values, only }: { personId: string; page: PageDef; values: Record<string, string>; only?: SectionDef[] }): React.JSX.Element {
  const sections = only ?? page.sections
  return (
    <>
      {sections.map((s) => (
        <section key={s.title} style={card}>
          <h3 style={{ margin: 0, fontSize: 17 }}>{s.title}</h3>
          <div style={grid}>{s.fields.map((f) => { const k = keyOf(page.id, f.label); return <Answer key={k} personId={personId} def={f} k={k} value={values[k] ?? ''} /> })}</div>
        </section>
      ))}
      {!only && page.slots ? (
        <section style={card} data-testid="slots">
          <h3 style={{ margin: 0, fontSize: 17 }}>{page.slots.title}s (at most {page.slots.count})</h3>
          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
            {Array.from({ length: page.slots.count }, (_, i) => i + 1).map((n) => (
              <div key={n} style={{ padding: '14px 16px', borderRadius: 12, border: '1px dashed var(--border-strong)', display: 'grid', gap: 12 }}>
                <b style={{ fontSize: 13, color: 'var(--accent-label)' }}>{page.slots!.title} {n} of {page.slots!.count}</b>
                <div style={grid}>{page.slots!.fields.map((f) => { const k = keyOf(page.id, f.label, n); return <Answer key={k} personId={personId} def={f} k={k} value={values[k] ?? ''} /> })}</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  )
}
