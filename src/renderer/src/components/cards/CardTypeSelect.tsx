import React from 'react'
import { CARD_TYPES } from '../../../../shared/card-types'
import type { ProjectCardType } from '../../../../shared/dashboard-contract'

const field: React.CSSProperties = { width: '100%', padding: '8px 12px', height: 36, borderRadius: 8, background: 'var(--field)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: 13, boxSizing: 'border-box' }

/** The card type dropdown: every card type is listed, one is always chosen. Types that are not built yet are shown as Coming soon and can not be picked. */
export function CardTypeSelect({ value, onChange }: { value: ProjectCardType; onChange: (type: ProjectCardType) => void }): React.JSX.Element {
  const current = CARD_TYPES.find((t) => t.id === value)
  const ready = CARD_TYPES.filter((t) => t.ready && !t.system)
  const later = CARD_TYPES.filter((t) => !t.ready)
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <label htmlFor="card-type-select" style={{ fontSize: 13, fontWeight: 600 }}>Card type</label>
      <select id="card-type-select" data-testid="card-type-select" value={value} onChange={(e) => onChange(e.target.value as ProjectCardType)} style={field}>
        <optgroup label="Ready to create">
          {ready.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </optgroup>
        <optgroup label="Coming soon">
          {later.map((t) => <option key={t.id} value={t.id} disabled>{t.label} · Coming soon</option>)}
        </optgroup>
      </select>
      {current ? <p data-testid="card-type-description" style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>{current.description}</p> : null}
    </div>
  )
}
