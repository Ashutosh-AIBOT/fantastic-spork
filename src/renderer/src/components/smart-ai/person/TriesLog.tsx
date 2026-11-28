import React from 'react'
import type { PersonEntry } from '../../../../../shared/contracts/ipc'
import { WAYS } from '../../../../../shared/person-pages'
import { AddForm, type FormField } from './AddForm'
import { Entries } from './Entries'
import { card } from './ui'
import { usePersonStore } from './use-person-data'

export const RESULTS = ['Worked', 'Failed', 'Still learning'] as const
const COLOR = { Worked: 'var(--success)', Failed: 'var(--danger)', 'Still learning': 'var(--warning)' } as const

/** What I tried, what came of it and what I learned: for one way to earn (`way`) or for all of them. */
export function TriesLog({ personId, entries, way }: { personId: string; entries: PersonEntry[]; way?: string }): React.JSX.Element {
  const list = entries.filter((e) => e.kind === 'try' && (!way || e.way === way))
  const fields: FormField[] = [...(way ? [] : [{ key: 'way', label: 'Which way to earn', kind: 'select' as const, options: WAYS.map((w) => w.title) }]), { key: 'what', label: 'What I tried', wide: true }, { key: 'result', label: 'What came of it', kind: 'select', options: RESULTS }, { key: 'money', label: 'Money made or lost', kind: 'number' }, { key: 'lesson', label: 'What I learned', kind: 'long' }]
  return (
    <section style={card} data-testid="tries-log">
      <h3 style={{ margin: 0, fontSize: 17 }}>Tries and failures</h3>
      <AddForm fields={fields} button="Add this try" testId="tries-form" onAdd={(d) => { const { way: w, ...data } = d; void usePersonStore.getState().add(personId, 'try', data as PersonEntry['data'], way ?? (WAYS.find((x) => x.title === w)?.id)) }} />
      <Entries personId={personId} list={list} empty="Nothing tried yet. Write the first try, even a small one." render={(e) => (
        <>{e.way ? <small style={{ color: 'var(--accent-label)' }}>{WAYS.find((w) => w.id === e.way)?.title ?? e.way}</small> : null}<div><b>{String(e.data.what ?? '')}</b> {e.data.result ? <span style={{ color: COLOR[e.data.result as keyof typeof COLOR] ?? 'var(--text-muted)' }}>· {String(e.data.result)}</span> : null}{e.data.money !== undefined ? <span> · money {String(e.data.money)}</span> : null}</div>{e.data.lesson ? <div style={{ color: 'var(--text-secondary)' }}>Learned: {String(e.data.lesson)}</div> : null}</>
      )} />
    </section>
  )
}
