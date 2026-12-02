import React from 'react'
import type { PersonEntry } from '../../../../../shared/contracts/ipc'
import { STAGES, STAGE_STATUS, TOP_ONE } from '../../../../../shared/person-home'
import { keyOf } from '../../../../../shared/person-pages'
import { Answer } from './Answer'
import { AddForm } from './AddForm'
import { Entries } from './Entries'
import { usePersonStore } from './use-person-data'

const Done = ({ personId, e }: { personId: string; e: PersonEntry }): React.JSX.Element => (
  <label className="s-0da5f422"><input type="checkbox" checked={e.data.done === true} onChange={(ev) => void usePersonStore.getState().patch(personId, e.id, { done: ev.target.checked })} /><span style={{ textDecoration: e.data.done === true ? 'line-through' : 'none' }}><b>{String(e.data.text ?? '')}</b>{e.data.number !== undefined ? ` · ${e.data.number}${e.data.unit ? ` ${e.data.unit}` : ''}` : ''}{e.data.due ? ` · by ${e.data.due}` : ''}</span></label>
)

/** The five stages to Top 1, then my targets and my wishes (each can be ticked done). */
export function Targets({ personId, entries, values }: { personId: string; entries: PersonEntry[]; values: Record<string, string> }): React.JSX.Element {
  const of = (k: PersonEntry['kind']): PersonEntry[] => entries.filter((e) => e.kind === k)
  const add = (kind: 'target' | 'wish') => (d: Record<string, string | number>): void => void usePersonStore.getState().add(personId, kind, { ...d, done: false })
  return (
    <>
      <section className="u-card" data-testid="stages-editor">
        <h3 className="s-a270944d">The five stages to Top 1</h3>
        <p className="u-warn s-2a0ca835">{TOP_ONE}</p>
        {Array.from({ length: STAGES }, (_, i) => i + 1).map((n) => (
          <div key={n} className="u-bt s-ef8df17f">
            <b className="s-6f6522a1">Stage {n}</b>
            {([{ name: 'Target' }, { name: 'Unit' }, { name: 'Due' }, { name: 'Status', options: STAGE_STATUS }] as Array<{ name: string; options?: readonly string[] }>).map((f) => { const k = keyOf('stage', f.name, n); return <Answer key={k} personId={personId} def={{ label: f.name, kind: f.options ? 'select' : 'text', options: f.options }} k={k} value={values[k] ?? ''} /> })}
            {n === 1 ? (
              <>
                <Answer personId={personId} def={{ label: 'Target monthly amount ($)', kind: 'number' }} k="stage:1:target_monthly_amount" value={values['stage:1:target_monthly_amount'] ?? ''} />
                <Answer personId={personId} def={{ label: 'Runway months saved', kind: 'number' }} k="stage:1:runway_months_saved" value={values['stage:1:runway_months_saved'] ?? ''} />
              </>
            ) : null}
          </div>
        ))}
      </section>
      <section className="u-card"><h3 className="s-a270944d">My targets</h3>
        <AddForm testId="target-form" button="Add target" fields={[{ key: 'text', label: 'Target', wide: true }, { key: 'number', label: 'Number', kind: 'number' }, { key: 'unit', label: 'Unit (money, followers, hours...)' }, { key: 'due', label: 'By when', kind: 'date' }]} onAdd={add('target')} />
        <Entries personId={personId} list={of('target')} empty="No target yet." render={(e) => <Done personId={personId} e={e} />} /></section>
      <section className="u-card"><h3 className="s-a270944d">My wishes</h3>
        <AddForm testId="wish-form" button="Add wish" fields={[{ key: 'text', label: 'A wish', wide: true }]} onAdd={add('wish')} />
        <Entries personId={personId} list={of('wish')} empty="No wish yet. Wishes can be big." render={(e) => <Done personId={personId} e={e} />} /></section>
    </>
  )
}
