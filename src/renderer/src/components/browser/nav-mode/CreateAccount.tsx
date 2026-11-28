import React, { useState } from 'react'
import { lifeOf } from '../../../../../shared/cosmos'
import { getMergedCelestials, useCelestialStore } from '../../../lib/celestial-store'
import { useCosmos } from '../../../lib/cosmos'
import { usePeople } from '../../../lib/people'
import { COUNTRIES, flagOf } from '../../../../../shared/countries'
import { ModalShell } from '../../../layout/ModalShell'

/** The create-account window. Where life is not possible it says why and sends the person to the planet where it is; otherwise it asks for a name. */
export function CreateAccount({ onClose }: { onClose: () => void }): React.JSX.Element {
  const { system, planet } = useCosmos((s) => s.path)
  const goHome = useCosmos((s) => s.goHome)
  const create = usePeople((s) => s.create)
  const entities = useCelestialStore((s) => s.entities)
  const [name, setName] = useState('')
  const [country, setCountry] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const place = getMergedCelestials(system, entities).find((p) => p.id === planet)
  const builtInLife = lifeOf(planet)
  const life = builtInLife.possible
    ? builtInLife
    : place?.isCustom && place.life
      ? place.life
      : builtInLife
  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setBusy(true)
    const err = await create(name, planet, country || undefined)
    setBusy(false)
    if (err) setError(err); else onClose()
  }
  const field: React.CSSProperties = { padding: '12px 14px', borderRadius: 10, border: '1px solid var(--border-strong)', background: 'var(--field)', color: 'var(--text)', fontSize: 15, width: '100%', boxSizing: 'border-box' }
  const label: React.CSSProperties = { display: 'grid', gap: 7, fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }
  const card: React.CSSProperties = { width: 'min(440px, 92%)', display: 'grid', gap: 16, padding: '34px 32px 30px', borderRadius: 20, textAlign: 'center', border: '1px solid var(--border-strong)', background: 'var(--surface-1)', boxShadow: 'var(--shadow-lg)' }
  const where = place?.name ?? 'this planet'
  return (
    <ModalShell title="Create account" icon="👤" subtitle={place?.name} label="Create account" bare onClose={onClose}>
      <div style={{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: '24px 0', position: 'relative' }}>
        <button type="button" aria-label="Close" onClick={onClose} style={{ position: 'absolute', top: 6, right: 6, width: 34, height: 34, borderRadius: 10, border: '1px solid var(--border-strong)', background: 'transparent', color: 'var(--text)', cursor: 'pointer' }}>✕</button>
        {life.possible ? (
          <form onSubmit={(e) => void submit(e)} style={{ ...card, textAlign: 'left' }} data-testid="create-account-form">
            <div style={{ display: 'grid', gap: 8, justifyItems: 'center', textAlign: 'center' }}>
              <span aria-hidden style={{ fontSize: 44, lineHeight: 1 }}>{place?.icon ?? '🌍'}</span>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>Create your account</h2>
              <small style={{ color: 'var(--accent-text)', letterSpacing: '.18em', textTransform: 'uppercase' }}>on {where}</small>
              <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5 }}>{life.reason} Add your name to start living on {where}.</p>
            </div>
            <label style={label}>Your name
              <input autoFocus value={name} maxLength={60} placeholder="e.g. Asha Rao" onChange={(e) => { setName(e.target.value); setError(null) }} aria-label="Your name" style={field} />
            </label>
            <label style={label}>Country (optional)
              <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country" data-testid="create-account-country" style={field}>
                <option value="">World (no country)</option>
                {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{flagOf(c.code)} {c.name}</option>)}
              </select>
            </label>
            {error ? <p role="alert" style={{ margin: 0, color: 'var(--danger)', fontSize: 13 }}>{error}</p> : null}
            <button type="submit" disabled={busy || name.trim().length === 0} data-testid="create-account-submit" style={{ padding: '13px 16px', borderRadius: 12, border: 0, fontSize: 15, fontWeight: 700, color: 'var(--accent-label)', cursor: busy || name.trim().length === 0 ? 'not-allowed' : 'pointer', opacity: busy || name.trim().length === 0 ? 0.45 : 1, background: 'var(--accent)' }}>{busy ? 'Creating…' : 'Create account'}</button>
          </form>
        ) : (
          <div style={card} data-testid="no-life-message">
            <span aria-hidden style={{ fontSize: 44, lineHeight: 1 }}>{place?.icon ?? '🪐'}</span>
            <h2 style={{ margin: 0, fontSize: 22 }}>Life is not possible on {where} yet</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5 }}>{life.reason}</p>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5 }}>You can create your account on Earth, the only world where life is possible for now. Once a settlement is established on {where} and life becomes possible, come back and create your account here.</p>
            <button type="button" data-testid="go-to-earth" onClick={() => { goHome(); onClose() }} style={{ padding: '13px 16px', borderRadius: 12, border: 0, fontSize: 15, fontWeight: 700, color: 'var(--accent-label)', cursor: 'pointer', background: 'var(--accent)' }}>Go to Earth</button>
          </div>
        )}
      </div>
    </ModalShell>
  )
}
