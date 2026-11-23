import React from 'react'
import { MORE_WAYS, WAY_STATUS, keyOf } from '../../../../../shared/person-pages'
import { Answer } from './Answer'
import { card } from './ui'

/** Every other way to make money: a status, an income and a note for each. */
export function More({ personId, values }: { personId: string; values: Record<string, string> }): React.JSX.Element {
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {MORE_WAYS.map((w) => (
        <section key={w} style={{ ...card, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', alignItems: 'start' }} data-testid="more-way">
          <b style={{ gridColumn: '1 / -1' }}>{w}</b>
          {[{ label: 'Status', suffix: 'status', kind: 'select' as const }, { label: 'Monthly income', suffix: 'income', kind: 'number' as const }, { label: 'Note', suffix: 'note', kind: 'text' as const }].map((f) => { const k = keyOf('more', `${w} ${f.suffix}`); return <Answer key={k} personId={personId} def={{ label: f.label, kind: f.kind, options: f.kind === 'select' ? WAY_STATUS : undefined }} k={k} value={values[k] ?? ''} /> })}
        </section>
      ))}
    </div>
  )
}
