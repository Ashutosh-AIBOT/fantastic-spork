import React, { useState } from 'react'
import type { Company } from '../../../../shared/company-contract'
import { WorkspaceInfo } from '../browser/nav-mode/WorkspaceInfo'

/** Step 3: the first working space, by name only. No email or account is asked yet. */
export function WorkspaceStep({ onCreated }: { onCreated: (company: Company) => void }): React.JSX.Element {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) { setError('Please add a name for your working space.'); return }
    setBusy(true)
    try { onCreated(await window.api.company.create(clean)) } catch (err) { setError(err instanceof Error ? err.message : 'Could not create the working space.') } finally { setBusy(false) }
  }
  return (
    <div className="welcome-card" data-testid="welcome-workspace">
      <h2>Create your first working space</h2>
      <p className="welcome-lead">A working space holds your profiles and project cards. You can create more later from the account menu.</p>
      <WorkspaceInfo />
      <form onSubmit={(e) => void submit(e)} className="welcome-form">
        <label>Working space name
          <input autoFocus value={name} maxLength={80} aria-label="Working space name" onChange={(e) => { setName(e.target.value); setError(null) }} />
        </label>
        {error ? <p role="alert" className="welcome-error">{error}</p> : null}
        <div className="welcome-actions">
          <button type="submit" className="welcome-primary" data-testid="welcome-workspace-submit" disabled={busy || name.trim().length === 0}>{busy ? 'Creating…' : 'Create working space'}</button>
        </div>
      </form>
    </div>
  )
}
