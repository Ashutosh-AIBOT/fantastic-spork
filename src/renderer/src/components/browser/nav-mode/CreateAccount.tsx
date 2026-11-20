import React, { useState } from 'react'
import { lifeOf, planetsOf } from '../../../../../shared/cosmos'
import { useCosmos } from '../../../lib/cosmos'
import { usePeople } from '../../../lib/people'
import { COUNTRIES, flagOf } from '../../../../../shared/countries'
import { ModalShell } from '../../../layout/ModalShell'

/** The create-account window. Where life is not possible it says why and sends the person to the planet where it is; otherwise it asks for a name. */
export function CreateAccount({ onClose }: { onClose: () => void }): React.JSX.Element {
  const { system, planet } = useCosmos((s) => s.path)
  const goHome = useCosmos((s) => s.goHome)
  const create = usePeople((s) => s.create)
  const [name, setName] = useState('')
  const [country, setCountry] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const place = planetsOf(system).find((p) => p.id === planet)
  const life = lifeOf(planet)
  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setBusy(true)
    const err = await create(name, planet, country || undefined)
    setBusy(false)
    if (err) setError(err); else onClose()
  }
  return (
    <ModalShell title="Create account" icon="👤" subtitle={place?.name} label="Create account" onClose={onClose}>
      {life.possible ? (
        <form onSubmit={(e) => void submit(e)} style={{ padding: '8px 4px', display: 'grid', gap: 12, maxWidth: 420 }} data-testid="create-account-form">
          <p style={{ margin: 0 }}>{life.reason} Add your name to start living on {place?.name}.</p>
          <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>Your name
            <input autoFocus value={name} maxLength={60} onChange={(e) => { setName(e.target.value); setError(null) }} aria-label="Your name" style={{ padding: '10px 12px', borderRadius: 8 }} />
          </label>
          <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>Country (optional)
            <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country" data-testid="create-account-country" style={{ padding: '10px 12px', borderRadius: 8 }}>
              <option value="">World (no country)</option>
              {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{flagOf(c.code)} {c.name}</option>)}
            </select>
          </label>
          {error ? <p role="alert" style={{ margin: 0, color: '#f87171' }}>{error}</p> : null}
          <button type="submit" disabled={busy || name.trim().length === 0} data-testid="create-account-submit">{busy ? 'Creating…' : 'Create account'}</button>
        </form>
      ) : (
        <div style={{ padding: '8px 4px', display: 'grid', gap: 12, maxWidth: 440 }} data-testid="no-life-message">
          <h3 style={{ margin: 0 }}>Life is not possible on {place?.name} yet</h3>
          <p style={{ margin: 0 }}>{life.reason}</p>
          <p style={{ margin: 0 }}>You can create your account on Earth, the only world where life is possible for now. Once a settlement is established on {place?.name} and life becomes possible, come back and create your account here.</p>
          <button type="button" data-testid="go-to-earth" onClick={() => { goHome(); onClose() }}>Go to Earth</button>
        </div>
      )}
    </ModalShell>
  )
}
