import React from 'react'
import type { PersonEntry } from '../../../../../shared/contracts/ipc'
import { usePersonStore } from './use-person-data'

/** A list of history entries, newest first, each with what was written and a Remove. `render` draws the body of one entry. */
export function Entries({ personId, list, render, empty, testId }: { personId: string; list: PersonEntry[]; render: (e: PersonEntry) => React.ReactNode; empty: string; testId?: string }): React.JSX.Element {
  if (list.length === 0) return <p className="u-muted s-f334e660">{empty}</p>
  return (
    <ul data-testid={testId} className="s-5039b351">
      {[...list].reverse().map((e) => (
        <li key={e.id} className="u-s2 s-d58f0c51">
          <div className="s-d28d379a"><small className="u-muted">{new Date(e.at).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}</small>{render(e)}</div>
          <button type="button" className="u-ghost" onClick={() => void usePersonStore.getState().remove(personId, e.id)}>Remove</button>
        </li>
      ))}
    </ul>
  )
}
