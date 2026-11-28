import React, { useState } from 'react'
import { lifeOf } from '../../../../../shared/cosmos'
import { getMergedCelestials, useCelestialStore } from '../../../lib/celestial-store'
import { useCosmos } from '../../../lib/cosmos'
import { usePeople } from '../../../lib/people'
import { COUNTRIES, flagOf } from '../../../../../shared/countries'
import { ModalShell } from '../../../layout/ModalShell'
import { GlobeIcon, PlanetIcon } from '../../common/ShellIcons'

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
  const cardStyle: React.CSSProperties = { width: 'min(440px, 92%)', padding: '34px 32px 30px', borderRadius: 20, textAlign: 'center' }
  const where = place?.name ?? 'this planet'
  return (
    <ModalShell title="Create account" icon="👤" subtitle={place?.name} label="Create account" bare onClose={onClose}>
      <div style={{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: '24px 0', position: 'relative' }}>
        <button type="button" aria-label="Close" onClick={onClose} className="btn btn-ghost btn-icon" style={{ position: 'absolute', top: 6, right: 6 }}>✕</button>
        {life.possible ? (
          <form onSubmit={(e) => void submit(e)} className="u-card u-bd-strong u-sh-lg" style={{ ...cardStyle, textAlign: 'left', gap: 16 }} data-testid="create-account-form">
            <div style={{ display: 'grid', gap: 8, justifyItems: 'center', textAlign: 'center' }}>
              <span className="icon-tile u-wash-accent u-accent" aria-hidden style={{ width: 48, height: 48, borderRadius: 12, display: 'grid', placeContent: 'center' }}><GlobeIcon size={24} /></span>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 600, fontFamily: 'var(--font-title)' }}>Create your account</h2>
              <small className="u-accent" style={{ letterSpacing: '.18em', textTransform: 'uppercase' }}>on {where}</small>
              <p className="u-sec" style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.5 }}>{life.reason} Add your name to start living on {where}.</p>
            </div>
            <label className="u-label" style={{ display: 'grid', gap: 7, fontSize: 12, letterSpacing: '.08em' }}>Your name
              <input autoFocus value={name} maxLength={60} placeholder="e.g. Asha Rao" onChange={(e) => { setName(e.target.value); setError(null) }} aria-label="Your name" className="input" />
            </label>
            <label className="u-label" style={{ display: 'grid', gap: 7, fontSize: 12, letterSpacing: '.08em' }}>Country (optional)
              <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country" data-testid="create-account-country" className="select">
                <option value="">World (no country)</option>
                {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{flagOf(c.code)} {c.name}</option>)}
              </select>
            </label>
            {error ? <p role="alert" className="u-bad" style={{ margin: 0, fontSize: 13 }}>{error}</p> : null}
            <button type="submit" disabled={busy || name.trim().length === 0} data-testid="create-account-submit" className="btn btn-primary" style={{ width: '100%' }}>{busy ? 'Creating…' : 'Create account'}</button>
          </form>
        ) : (
          <div className="u-card u-bd-strong u-sh-lg" style={{ ...cardStyle, gap: 16 }} data-testid="no-life-message">
            <span className="icon-tile u-wash-accent u-accent" aria-hidden style={{ width: 48, height: 48, borderRadius: 12, display: 'grid', placeContent: 'center', margin: '0 auto' }}><PlanetIcon size={24} /></span>
            <h2 style={{ margin: 0, fontSize: 22, fontFamily: 'var(--font-title)' }}>Life is not possible on {where} yet</h2>
            <p className="u-sec" style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>{life.reason}</p>
            <p className="u-sec" style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>You can create your account on Earth, the only world where life is possible for now. Once a settlement is established on {where} and life becomes possible, come back and create your account here.</p>
            <button type="button" data-testid="go-to-earth" onClick={() => { goHome(); onClose() }} className="btn btn-primary" style={{ width: '100%' }}>Go to Earth</button>
          </div>
        )}
      </div>
    </ModalShell>
  )
}
