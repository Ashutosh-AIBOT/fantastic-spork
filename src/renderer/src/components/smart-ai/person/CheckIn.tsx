import React from 'react'
import type { PersonEntry } from '../../../../../shared/contracts/ipc'
import { AddForm, type FormField } from './AddForm'
import { Entries } from './Entries'
import { card } from './ui'
import { usePersonStore } from './use-person-data'

export const FEELINGS = ['5 · Great', '4 · Good', '3 · Okay', '2 · Low', '1 · Very low'] as const
const FIELDS: FormField[] = [
  { key: 'feeling', label: 'How I feel', kind: 'select', options: FEELINGS }, { key: 'energy', label: 'Energy', kind: 'select', options: FEELINGS }, { key: 'hours', label: 'Hours I worked', kind: 'number' }, { key: 'money', label: 'Money I made today', kind: 'number' },
  { key: 'did', label: 'What I did today', kind: 'long' }, { key: 'wrong', label: 'What went wrong or held me back', kind: 'long' }, { key: 'tomorrow', label: 'My plan for tomorrow', kind: 'long' }, { key: 'note', label: 'Anything else', kind: 'long' }
]

/** The daily check-in: how today went. Every check-in is kept in the history, so a later page or an AI agent can see how things really are going. */
export function CheckIn({ personId, entries }: { personId: string; entries: PersonEntry[] }): React.JSX.Element {
  const list = entries.filter((e) => e.kind === 'checkin')
  const row = (e: PersonEntry, k: string, name: string): React.ReactNode => (e.data[k] !== undefined ? <div><span style={{ color: 'var(--text-muted)' }}>{name}: </span>{String(e.data[k])}</div> : null)
  return (
    <>
      <section style={card}><h3 style={{ margin: 0, fontSize: 17 }}>Today</h3><AddForm fields={FIELDS} button="Save today’s check-in" testId="checkin-form" onAdd={(d) => void usePersonStore.getState().add(personId, 'checkin', d)} /></section>
      <section style={card}><h3 style={{ margin: 0, fontSize: 17 }}>History ({list.length})</h3>
        <Entries personId={personId} list={list} testId="checkin-history" empty="No check-in yet. The first one starts the history." render={(e) => <>{row(e, 'feeling', 'Feeling')}{row(e, 'energy', 'Energy')}{row(e, 'hours', 'Hours')}{row(e, 'money', 'Money')}{row(e, 'did', 'Did')}{row(e, 'wrong', 'Held me back')}{row(e, 'tomorrow', 'Tomorrow')}{row(e, 'note', 'Note')}</>} />
      </section>
    </>
  )
}
