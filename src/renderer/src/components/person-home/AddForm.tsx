import React, { useState } from 'react'
import { input, label, primary } from './ui'

export interface FormField { key: string; label: string; kind?: 'text' | 'long' | 'number' | 'select' | 'date'; options?: readonly string[]; wide?: boolean }

/** A small form that adds one entry to the history: text, long text, number, date or a choice. Empty fields are left out; the form clears after adding. */
export function AddForm({ fields, button, onAdd, testId }: { fields: FormField[]; button: string; onAdd: (data: Record<string, string | number>) => void; testId?: string }): React.JSX.Element {
  const [v, setV] = useState<Record<string, string>>({})
  const submit = (e: React.FormEvent): void => {
    e.preventDefault()
    const data: Record<string, string | number> = {}
    for (const f of fields) { const x = (v[f.key] ?? '').trim(); if (!x) continue; const n = Number(x.replace(/,/g, '')); data[f.key] = f.kind === 'number' && Number.isFinite(n) ? n : x }
    if (Object.keys(data).length === 0) return
    onAdd(data); setV({})
  }
  return (
    <form onSubmit={submit} data-testid={testId} style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', alignItems: 'end' }}>
      {fields.map((f) => (
        <label key={f.key} style={{ display: 'grid', gap: 5, gridColumn: f.wide || f.kind === 'long' ? '1 / -1' : undefined }}><span style={label}>{f.label}</span>
          {f.kind === 'long' ? <textarea aria-label={f.label} rows={3} value={v[f.key] ?? ''} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} style={{ ...input, resize: 'vertical' }} />
            : f.kind === 'select' ? <select aria-label={f.label} value={v[f.key] ?? ''} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} style={input}><option value="">Choose</option>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>
            : <input aria-label={f.label} type={f.kind === 'date' ? 'date' : 'text'} inputMode={f.kind === 'number' ? 'decimal' : undefined} value={v[f.key] ?? ''} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} style={input} />}
        </label>
      ))}
      <div style={{ gridColumn: '1 / -1' }}><button type="submit" style={primary}>{button}</button></div>
    </form>
  )
}
