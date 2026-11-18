import React, { useState } from 'react'
import { planetsOf } from '../../../../shared/cosmos'
import { useCosmos } from '../../lib/cosmos'
import { usePeople } from '../../lib/people'
import { useWelcomeUi } from './use-welcome'

const GETS: ReadonlyArray<{ icon: string; name: string; text: string }> = [
  { icon: '🏠', name: 'Home', text: 'Your own home: a plain browser to start from.' },
  { icon: '🏢', name: 'Working Spaces', text: 'Create as many as you need. Each holds its own profiles and cards.' },
  { icon: '🙂', name: 'Profiles', text: 'Global, Individual and a read-only Observer, inside each working space.' },
  { icon: '🗂️', name: 'Cards', text: 'Project cards with a dashboard, Slack, Teams, WhatsApp and more.' }
]

/** Step 2: create your identity on the planet you chose. Only a name you type is saved; the planet rule is checked again in main. */
export function IdentityStep(): React.JSX.Element {
  const { system, planet } = useCosmos((s) => s.path)
  const create = usePeople((s) => s.create)
  const set = useWelcomeUi((s) => s.set)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const place = planetsOf(system).find((p) => p.id === planet)
  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setBusy(true)
    const err = await create(name, planet)
    setBusy(false)
    if (err) setError(err)
  }
  return (
    <div className="welcome-card" data-testid="welcome-identity">
      <h2>Create your identity in our cosmic system</h2>
      <p className="welcome-lead">You are on {place?.name}. All services are now available to you.</p>
      <ul className="welcome-gets" aria-label="What you get">
        {GETS.map((g) => <li key={g.name}><span aria-hidden="true">{g.icon}</span><span><b>{g.name}</b><small>{g.text}</small></span></li>)}
      </ul>
      <form onSubmit={(e) => void submit(e)} className="welcome-form">
        <label>Your name
          <input autoFocus value={name} maxLength={60} aria-label="Your name" onChange={(e) => { setName(e.target.value); setError(null) }} />
        </label>
        {error ? <p role="alert" className="welcome-error">{error}</p> : null}
        <div className="welcome-actions">
          <button type="button" className="welcome-secondary" onClick={() => set({ placeConfirmed: false })}>Back</button>
          <button type="submit" className="welcome-primary" data-testid="welcome-identity-submit" disabled={busy || name.trim().length === 0}>{busy ? 'Creating…' : 'Create identity'}</button>
        </div>
      </form>
    </div>
  )
}
