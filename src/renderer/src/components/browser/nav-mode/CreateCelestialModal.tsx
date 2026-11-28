import React, { useState } from 'react'
import { BASE_CARD_LEVELS, type CardLevelId, type L6CelestialKind } from '../../../../../shared/card-levels'
import { useCelestialStore } from '../../../lib/celestial-store'
import { ModalShell } from '../../../layout/ModalShell'

interface CreateCelestialModalProps {
  level: Extract<CardLevelId, 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7'>
  parentId: string | null
  parentName?: string
  onCreated: (id: string) => void
  onClose: () => void
}

export function CreateCelestialModal({ level, parentId, parentName, onCreated, onClose }: CreateCelestialModalProps): React.JSX.Element {
  const blueprint = BASE_CARD_LEVELS[level]
  const createEntity = useCelestialStore((s) => s.createEntity)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<L6CelestialKind>('planet')
  const [note, setNote] = useState('')
  const [fields, setFields] = useState<Array<{ key: string; value: string }>>([])
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault()
    try {
      const customFields: Record<string, string> = {}
      for (const f of fields) {
        if (f.key.trim()) customFields[f.key.trim()] = f.value.trim()
      }
      const entity = createEntity(level, {
        name,
        parentId,
        note,
        ...(level === 'L6' ? { kind } : {}),
        ...(Object.keys(customFields).length > 0 ? { customFields } : {})
      })
      onCreated(entity.id)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <ModalShell
      title={`New ${blueprint.title} (${level})`}
      icon={blueprint.icon}
      subtitle={parentName ? `Under ${parentName} · Inherits ${level} Base Reference Card` : `Inherits ${level} Base Reference Card`}
      label={`Create ${blueprint.title}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12, padding: '8px 4px', minWidth: 320 }}>
        <label style={{ display: 'grid', gap: 4, fontSize: 12.5, color: 'var(--text-secondary)' }}>
          <span>Name</span>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => { setName(e.target.value); setError(null) }}
            placeholder={level === 'L6' ? 'e.g. Mangal, Sun, Moon' : `e.g. New ${blueprint.title}`}
            style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--field)', color: 'var(--text)', fontSize: 13 }}
          />
        </label>

        {level === 'L6' ? (
          <label style={{ display: 'grid', gap: 4, fontSize: 12.5, color: 'var(--text-secondary)' }}>
            <span>Celestial Kind (under L5 Star System)</span>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as L6CelestialKind)}
              style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--field)', color: 'var(--text)', fontSize: 13 }}
            >
              <option value="planet">🪐 Planet (e.g. Earth, Mangal)</option>
              <option value="star">☀️ Star (e.g. Sun)</option>
              <option value="moon">🌙 Moon (e.g. Moon)</option>
              <option value="celestial">✨ Other Celestial Body</option>
            </select>
          </label>
        ) : null}

        <label style={{ display: 'grid', gap: 4, fontSize: 12.5, color: 'var(--text-secondary)' }}>
          <span>Note (optional)</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional description"
            style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--field)', color: 'var(--text)', fontSize: 13 }}
          />
        </label>

        <div style={{ display: 'grid', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
            <span>Custom Fields (optional)</span>
            <button
              type="button"
              data-testid="celestial-add-field"
              onClick={() => setFields((prev) => [...prev, { key: '', value: '' }])}
              style={{ padding: '3px 8px', borderRadius: 6, border: '1px solid var(--border-strong)', background: 'var(--border)', color: 'var(--text)', fontSize: 11.5, cursor: 'pointer' }}
            >
              + Add Field
            </button>
          </div>
          {fields.map((f, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6 }}>
              <input
                type="text"
                aria-label={`Field name ${idx + 1}`}
                placeholder="Key (e.g. Orbit)"
                value={f.key}
                onChange={(e) => setFields((prev) => prev.map((row, i) => (i === idx ? { ...row, key: e.target.value } : row)))}
                style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border-strong)', background: 'var(--field)', color: 'var(--text)', fontSize: 12 }}
              />
              <input
                type="text"
                aria-label={`Field value ${idx + 1}`}
                placeholder="Value (e.g. 687 days)"
                value={f.value}
                onChange={(e) => setFields((prev) => prev.map((row, i) => (i === idx ? { ...row, value: e.target.value } : row)))}
                style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border-strong)', background: 'var(--field)', color: 'var(--text)', fontSize: 12 }}
              />
              <button
                type="button"
                aria-label={`Remove field ${idx + 1}`}
                onClick={() => setFields((prev) => prev.filter((_, i) => i !== idx))}
                style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border-strong)', background: 'transparent', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {error ? <div style={{ color: 'var(--danger)', fontSize: 12 }}>{error}</div> : null}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button type="button" onClick={onClose} style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'transparent', color: 'var(--text-secondary)', fontSize: 12.5, cursor: 'pointer' }}>
            Cancel
          </button>
          <button type="submit" style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid color-mix(in srgb, var(--accent) 50%, transparent)', background: 'color-mix(in srgb, var(--accent) 28%, transparent)', color: 'var(--text)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            Create {level} Card
          </button>
        </div>
      </form>
    </ModalShell>
  )
}
