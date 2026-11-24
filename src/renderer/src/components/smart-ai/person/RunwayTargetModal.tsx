import React, { useState } from 'react'
import { keyOf } from '../../../../../shared/person-pages'
import { input, label, primary, ghost } from './ui'
import { usePersonStore } from './use-person-data'

export interface RunwayTargetModalProps {
  personId: string
  currentDesc: string
  currentStatus: string
  currentAmount: number
  currentMonths: number
  onClose: () => void
}

/** Modal to set or update the Stage 1 Family Safety Runway target ($5,000/mo baseline). */
export function RunwayTargetModal({
  personId,
  currentDesc,
  currentStatus,
  currentAmount,
  currentMonths,
  onClose
}: RunwayTargetModalProps): React.JSX.Element {
  const [desc, setDesc] = useState(currentDesc || 'Secure $5,000/mo family safety runway & baseline independence')
  const [amount, setAmount] = useState<number>(currentAmount || 5000)
  const [status, setStatus] = useState(currentStatus || 'In progress')
  const [months, setMonths] = useState<number>(currentMonths || 6)
  const [saving, setSaving] = useState(false)

  const handleSave = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setSaving(true)
    const store = usePersonStore.getState()
    await Promise.all([
      store.set(personId, keyOf('stage', 'Target', 1), desc),
      store.set(personId, keyOf('stage', 'Status', 1), status),
      store.set(personId, 'stage:1:target_monthly_amount', String(amount)),
      store.set(personId, 'stage:1:runway_months_saved', String(months))
    ])
    setSaving(false)
    onClose()
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: 16
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          width: 'min(500px, 100%)',
          background: '#12141a',
          border: '1px solid rgba(250,204,21,.3)',
          borderRadius: 16,
          padding: 24,
          display: 'grid',
          gap: 16,
          boxShadow: '0 20px 40px rgba(0,0,0,0.6)'
        }}
        role="dialog"
        aria-labelledby="runway-modal-title"
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 id="runway-modal-title" style={{ margin: 0, fontSize: 18, color: '#fef08a' }}>
            🛡️ Stage 1: Family Safety Runway Target
          </h3>
          <button type="button" onClick={onClose} style={ghost}>
            ✕
          </button>
        </div>

        <form onSubmit={(e) => void handleSave(e)} style={{ display: 'grid', gap: 14 }}>
          <div>
            <label style={label}>Monthly Runway Target ($ USD)</label>
            <input
              type="number"
              min={0}
              step={100}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
              style={{ ...input, marginTop: 4, fontSize: 16, fontWeight: 700, color: '#34d399' }}
              required
            />
          </div>

          <div>
            <label style={label}>Runway Buffer Goal (Months)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={months}
              onChange={(e) => setMonths(Number(e.target.value) || 1)}
              style={{ ...input, marginTop: 4 }}
              required
            />
            <small style={{ color: '#8b8fa8', fontSize: 11 }}>
              Target emergency fund: ${(amount * months).toLocaleString()}
            </small>
          </div>

          <div>
            <label style={label}>Target Description</label>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              style={{ ...input, marginTop: 4 }}
              required
            />
          </div>

          <div>
            <label style={label}>Current Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              style={{ ...input, marginTop: 4 }}
            >
              <option value="Not started">Not started</option>
              <option value="In progress">In progress</option>
              <option value="Active Runway">Active Runway</option>
              <option value="Achieved">Achieved (Fortress Secured)</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
            <button type="button" onClick={onClose} style={ghost}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ ...primary, background: 'linear-gradient(135deg, #eab308, #ca8a04)', color: '#000' }}
            >
              {saving ? 'Saving…' : 'Save Runway Target'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
