import React from 'react'
import { MORE_WAYS, WAY_STATUS, keyOf } from '../../../../../shared/person-pages'
import { Answer } from './Answer'

/** Every other way to make money: a status, an income and a note for each. */
export function More({ personId, values }: { personId: string; values: Record<string, string> }): React.JSX.Element {
  return (
    <div className="s-bf6ad35a">
      {MORE_WAYS.map((w) => (
        <section key={w} className="u-card s-52df22fa" data-testid="more-way">
          <b className="s-a66f410a">{w}</b>
          {[{ label: 'Status', suffix: 'status', kind: 'select' as const }, { label: 'Monthly income', suffix: 'income', kind: 'number' as const }, { label: 'Note', suffix: 'note', kind: 'text' as const }].map((f) => { const k = keyOf('more', `${w} ${f.suffix}`); return <Answer key={k} personId={personId} def={{ label: f.label, kind: f.kind, options: f.kind === 'select' ? WAY_STATUS : undefined }} k={k} value={values[k] ?? ''} /> })}
        </section>
      ))}
    </div>
  )
}
