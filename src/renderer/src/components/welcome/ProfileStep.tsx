import React, { useState } from 'react'
import type { Company } from '../../../../shared/company-contract'
import { usePeople } from '../../lib/people'
import { useWelcomeUi } from './use-welcome'

export type ProfileMode = 'under_global' | 'individual' | 'both'
const KINDS: ReadonlyArray<{ mode: ProfileMode; icon: string; name: string; text: string }> = [
  { mode: 'individual', icon: '🙂', name: 'Individual', text: 'One account of its own, with its own cards.' },
  { mode: 'under_global', icon: '🌐', name: 'Global', text: 'An account shared across the whole working space.' },
  { mode: 'both', icon: '✨', name: 'Both', text: 'Linked as a Global and as an Individual account.' }
]

export interface ProfileStepProps {
  workspace: Company | null
  create: (displayName: string, email: string, mode: ProfileMode) => Promise<void>
}

/** Step 4: the first profile: its kind, the working space it lives in, a display name and the Google email. The profile is required. */
export function ProfileStep({ workspace, create }: ProfileStepProps): React.JSX.Element {
  const set = useWelcomeUi((s) => s.set)
  const personName = usePeople((st) => st.people.find((x) => x.id === st.activeId)?.name ?? '')
  const [mode, setMode] = useState<ProfileMode>('individual')
  const [display, setDisplay] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!email.trim()) { setError('Please add the Google email for this profile.'); return }
    setBusy(true)
    try { await create(display.trim() || personName, email.trim(), mode); set({ profileDone: true, tail: 'ai' }) } catch (err) { setError(err instanceof Error ? err.message : 'Could not set up the profile.') } finally { setBusy(false) }
  }
  return (
    <div className="welcome-card" data-testid="welcome-profile">
      <h2>Create your first profile</h2>
      <p className="welcome-lead">It will live in <b>{workspace?.name ?? 'your working space'}</b>. Choose what kind of account it is.</p>
      <div className="welcome-choices" role="radiogroup" aria-label="Profile kind">
        {KINDS.map((k) => (
          <button key={k.mode} type="button" role="radio" aria-checked={mode === k.mode} className={`welcome-choice${mode === k.mode ? ' is-picked' : ''}`} data-testid={`welcome-kind-${k.mode}`} onClick={() => setMode(k.mode)}>
            <span className="welcome-choice-icon" aria-hidden="true">{k.icon}</span><span><b>{k.name}</b><small>{k.text}</small></span>
          </button>
        ))}
      </div>
      <form onSubmit={(e) => void submit(e)} className="welcome-form">
        <label>Profile name
          <input value={display} maxLength={60} aria-label="Profile name" placeholder={personName || 'Your name'} onChange={(e) => setDisplay(e.target.value)} />
        </label>
        <label>Google email
          <input type="email" value={email} aria-label="Google email" onChange={(e) => { setEmail(e.target.value); setError(null) }} />
        </label>
        {error ? <p role="alert" className="welcome-error">{error}</p> : null}
        <div className="welcome-actions">
          <button type="submit" className="welcome-primary" data-testid="welcome-profile-submit" disabled={busy}>{busy ? 'Setting up…' : 'Create profile'}</button>
        </div>
      </form>
    </div>
  )
}
