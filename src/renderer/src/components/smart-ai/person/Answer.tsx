import React, { useState } from 'react'
import type { FieldDef } from '../../../../../shared/person-pages'
import { ghost, input, label } from './ui'
import { usePersonStore } from './use-person-data'

/** One answer: shows the value (or "Not provided yet"); a click edits it, Enter or leaving saves, Esc cancels. A choice saves at once. */
export function Answer({ personId, def, k, value }: { personId: string; def: FieldDef; k: string; value: string }): React.JSX.Element {
  const [edit, setEdit] = useState(false)
  const [draft, setDraft] = useState(value)
  const save = (v: string): void => { setEdit(false); if (v.trim() !== value) void usePersonStore.getState().set(personId, k, v) }
  const wide = def.kind === 'long'
  return (
    <div style={{ minWidth: 0, gridColumn: wide ? '1 / -1' : undefined }} data-testid={`answer-${k}`}>
      <div style={label}>{def.label}</div>
      {def.kind === 'select' ? (
        <select aria-label={def.label} value={value} onChange={(e) => save(e.target.value)} style={{ ...input, marginTop: 4, maxWidth: 260 }}><option value="">Not provided yet</option>{def.options?.map((o) => <option key={o}>{o}</option>)}</select>
      ) : edit ? (
        wide ? <textarea autoFocus aria-label={def.label} value={draft} rows={4} onChange={(e) => setDraft(e.target.value)} onBlur={() => save(draft)} onKeyDown={(e) => { if (e.key === 'Escape') setEdit(false) }} style={{ ...input, marginTop: 4, resize: 'vertical' }} />
          : <input autoFocus aria-label={def.label} value={draft} inputMode={def.kind === 'number' ? 'decimal' : undefined} onChange={(e) => setDraft(e.target.value)} onBlur={() => save(draft)} onKeyDown={(e) => { if (e.key === 'Enter') save(draft); if (e.key === 'Escape') setEdit(false) }} style={{ ...input, marginTop: 4 }} />
      ) : (
        <button type="button" onClick={() => { setDraft(value); setEdit(true) }} title="Click to write" style={{ ...ghost, border: 0, padding: '4px 0', textAlign: 'left', fontSize: 15, color: value ? 'var(--text)' : 'var(--text-muted)', fontStyle: value ? 'normal' : 'italic', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', width: '100%' }}>{value || 'Not provided yet'}</button>
      )}
      {def.kind === 'number' && value && Number.isNaN(Number(value.replace(/,/g, ''))) ? <small style={{ color: 'var(--warning)' }}>Not a number</small> : null}
    </div>
  )
}
