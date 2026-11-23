import React from 'react'
import type { PersonEntry } from '../../../../../shared/contracts/ipc'
import { STAGES, STAGE_STATUS, TOP_ONE } from '../../../../../shared/person-home'
import { keyOf } from '../../../../../shared/person-pages'
import { Answer } from './Answer'
import { AddForm } from './AddForm'
import { Entries } from './Entries'
import { card } from './ui'
import { usePersonStore } from './use-person-data'

const Done = ({ personId, e }: { personId: string; e: PersonEntry }): React.JSX.Element => (
  <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={e.data.done === true} onChange={(ev) => void usePersonStore.getState().patch(personId, e.id, { done: ev.target.checked })} /><span style={{ textDecoration: e.data.done === true ? 'line-through' : 'none' }}><b>{String(e.data.text ?? '')}</b>{e.data.number !== undefined ? ` · ${e.data.number}${e.data.unit ? ` ${e.data.unit}` : ''}` : ''}{e.data.due ? ` · by ${e.data.due}` : ''}</span></label>
)

/** The five stages to Top 1, then my targets and my wishes (each can be ticked done). */
export function Targets({ personId, entries, values }: { personId: string; entries: PersonEntry[]; values: Record<string, string> }): React.JSX.Element {
  const of = (k: PersonEntry['kind']): PersonEntry[] => entries.filter((e) => e.kind === k)
  const add = (kind: 'target' | 'wish') => (d: Record<string, string | number>): void => void usePersonStore.getState().add(personId, kind, { ...d, done: false })
  return (
    <>
      <section style={card} data-testid="stages-editor">
        <h3 style={{ margin: 0, fontSize: 17 }}>The five stages to Top 1</h3>
        <p style={{ margin: 0, color: '#fdf3c4' }}>{TOP_ONE}</p>
        {Array.from({ length: STAGES }, (_, i) => i + 1).map((n) => (
          <div key={n} style={{ display: 'grid', gap: '10px 20px', gridTemplateColumns: '90px repeat(auto-fit, minmax(150px, 1fr))', alignItems: 'start', paddingTop: 10, borderTop: '1px solid rgba(255,255,255,.08)' }}>
            <b style={{ paddingTop: 18 }}>Stage {n}</b>
            {([{ name: 'Target' }, { name: 'Unit' }, { name: 'Due' }, { name: 'Status', options: STAGE_STATUS }] as Array<{ name: string; options?: readonly string[] }>).map((f) => { const k = keyOf('stage', f.name, n); return <Answer key={k} personId={personId} def={{ label: f.name, kind: f.options ? 'select' : 'text', options: f.options }} k={k} value={values[k] ?? ''} /> })}
          </div>
        ))}
      </section>
      <section style={card}><h3 style={{ margin: 0, fontSize: 17 }}>My targets</h3>
        <AddForm testId="target-form" button="Add target" fields={[{ key: 'text', label: 'Target', wide: true }, { key: 'number', label: 'Number', kind: 'number' }, { key: 'unit', label: 'Unit (money, followers, hours...)' }, { key: 'due', label: 'By when', kind: 'date' }]} onAdd={add('target')} />
        <Entries personId={personId} list={of('target')} empty="No target yet." render={(e) => <Done personId={personId} e={e} />} /></section>
      <section style={card}><h3 style={{ margin: 0, fontSize: 17 }}>My wishes</h3>
        <AddForm testId="wish-form" button="Add wish" fields={[{ key: 'text', label: 'A wish', wide: true }]} onAdd={add('wish')} />
        <Entries personId={personId} list={of('wish')} empty="No wish yet. Wishes can be big." render={(e) => <Done personId={personId} e={e} />} /></section>
    </>
  )
}
