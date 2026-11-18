import React, { useState } from 'react'
import { ModalShell } from '../../../layout/ModalShell'

/** The New Working Space window opened from the working space dropdown: a name, then the app creates and switches to it. */
export function NewWorkspaceWindow({ onCreate, onClose }: { onCreate: (name: string) => Promise<void>; onClose: () => void }): React.JSX.Element {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return
    setBusy(true)
    try { await onCreate(clean); onClose() } catch (err) { setError(err instanceof Error ? err.message : 'Could not create the working space.') } finally { setBusy(false) }
  }
  return (
    <ModalShell title="New Working Space" icon="🏢" label="New Working Space" onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} style={{ padding: '8px 4px', display: 'grid', gap: 12, maxWidth: 420 }} data-testid="new-workspace-form">
        <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>Working space name
          <input autoFocus value={name} maxLength={80} aria-label="Working space name" onChange={(e) => { setName(e.target.value); setError(null) }} style={{ padding: '10px 12px', borderRadius: 8 }} />
        </label>
        {error ? <p role="alert" style={{ margin: 0, color: '#f87171' }}>{error}</p> : null}
        <button type="submit" disabled={busy || name.trim().length === 0} data-testid="new-workspace-submit">{busy ? 'Creating…' : 'Create working space'}</button>
      </form>
    </ModalShell>
  )
}
