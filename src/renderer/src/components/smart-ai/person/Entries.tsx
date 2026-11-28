import React from 'react'
import type { PersonEntry } from '../../../../../shared/contracts/ipc'
import { ghost, muted } from './ui'
import { usePersonStore } from './use-person-data'

/** A list of history entries, newest first, each with what was written and a Remove. `render` draws the body of one entry. */
export function Entries({ personId, list, render, empty, testId }: { personId: string; list: PersonEntry[]; render: (e: PersonEntry) => React.ReactNode; empty: string; testId?: string }): React.JSX.Element {
  if (list.length === 0) return <p style={{ margin: 0, fontStyle: 'italic', color: 'var(--text-muted)' }}>{empty}</p>
  return (
    <ul data-testid={testId} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
      {[...list].reverse().map((e) => (
        <li key={e.id} style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-2)', display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'start' }}>
          <div style={{ minWidth: 0, display: 'grid', gap: 4, fontSize: 14, overflowWrap: 'anywhere' }}><small style={{ color: muted }}>{new Date(e.at).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}</small>{render(e)}</div>
          <button type="button" style={ghost} onClick={() => void usePersonStore.getState().remove(personId, e.id)}>Remove</button>
        </li>
      ))}
    </ul>
  )
}
