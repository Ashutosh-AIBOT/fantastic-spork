import React from 'react'
import type { PowerRow as Row } from '../../../../shared/contracts/collections'
import { WORLD_LEADERS } from '../../../../All-Scrapping/catalog.generated'
import { PowerRow } from './PowerRow'

/** The fields of world leaders. Each has a switch, and a folded list of its public people (name, role, country). */
export function LeadersBody({ rows, saving, onToggle }: { rows: readonly Row[]; saving: string | null; onToggle: (id: string, on: boolean) => void }): React.JSX.Element {
  return (
    <ul className="powers-list" data-testid="leaders-body">
      {rows.map((r) => {
        const field = WORLD_LEADERS.find((f) => `leaders-${f.key}` === r.id)
        return (
          <li key={r.id} className="powers-leader">
            <ul className="powers-list"><PowerRow row={r} saving={saving === r.id} meta={`${r.count ?? 0} people · ${field?.about ?? ''}`} onToggle={(v) => onToggle(r.id, v)} /></ul>
            {field ? (
              <details className="powers-people"><summary>Show the {field.people.length} people</summary>
                <ul>{field.people.map((p) => <li key={p.name}><b>{p.name}</b> — {p.role}{p.country ? ` · ${p.country}` : ''}</li>)}</ul>
              </details>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
