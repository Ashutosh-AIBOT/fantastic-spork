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
      <form onSubmit={handleSubmit} className="s-d3d55374">
        <label className="u-sec s-c8982c5c">
          <span>Name</span>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => { setName(e.target.value); setError(null) }}
            placeholder={level === 'L6' ? 'e.g. Mangal, Sun, Moon' : `e.g. New ${blueprint.title}`}
            className="u-bd-strong u-field u-text s-14270a6c"
          />
        </label>

        {level === 'L6' ? (
          <label className="u-sec s-c8982c5c">
            <span>Celestial Kind (under L5 Star System)</span>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as L6CelestialKind)}
              className="u-bd-strong u-field u-text s-14270a6c"
            >
              <option value="planet">🪐 Planet (e.g. Earth, Mangal)</option>
              <option value="star">☀️ Star (e.g. Sun)</option>
              <option value="moon">🌙 Moon (e.g. Moon)</option>
              <option value="celestial">✨ Other Celestial Body</option>
            </select>
          </label>
        ) : null}

        <label className="u-sec s-c8982c5c">
          <span>Note (optional)</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional description"
            className="u-bd-strong u-field u-text s-14270a6c"
          />
        </label>

        <div className="s-9dde1686">
          <div className="u-sec s-ba3869ec">
            <span>Custom Fields (optional)</span>
            <button
              type="button"
              data-testid="celestial-add-field"
              onClick={() => setFields((prev) => [...prev, { key: '', value: '' }])}
              className="u-bd-strong u-bg-border u-text s-27503407"
            >
              + Add Field
            </button>
          </div>
          {fields.map((f, idx) => (
            <div key={idx} className="s-df02b1fe">
              <input
                type="text"
                aria-label={`Field name ${idx + 1}`}
                placeholder="Key (e.g. Orbit)"
                value={f.key}
                onChange={(e) => setFields((prev) => prev.map((row, i) => (i === idx ? { ...row, key: e.target.value } : row)))}
                className="u-bd-strong u-field u-text s-68b48647"
              />
              <input
                type="text"
                aria-label={`Field value ${idx + 1}`}
                placeholder="Value (e.g. 687 days)"
                value={f.value}
                onChange={(e) => setFields((prev) => prev.map((row, i) => (i === idx ? { ...row, value: e.target.value } : row)))}
                className="u-bd-strong u-field u-text s-68b48647"
              />
              <button
                type="button"
                aria-label={`Remove field ${idx + 1}`}
                onClick={() => setFields((prev) => prev.filter((_, i) => i !== idx))}
                className="u-bd-strong u-clear u-muted s-8b275cee"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {error ? <div className="u-bad s-11fcdc57">{error}</div> : null}

        <div className="s-ead393d8">
          <button type="button" onClick={onClose} className="u-bd-strong u-clear u-sec s-ad305e2a">
            Cancel
          </button>
          <button type="submit" className="u-bd-accent-soft u-wash-accent u-text s-3d80be8b">
            Create {level} Card
          </button>
        </div>
      </form>
    </ModalShell>
  )
}
