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
      <div className="s-98309ce9">
        <button type="button" aria-label="Close" onClick={onClose} className="btn btn-ghost btn-icon s-735ca526">✕</button>
        {life.possible ? (
          <form onSubmit={(e) => void submit(e)} className="u-card u-bd-strong u-sh-lg" style={{ ...cardStyle, textAlign: 'left', gap: 16 }} data-testid="create-account-form">
            <div className="s-3dc8f599">
              <span className="icon-tile u-wash-accent u-accent s-cd1fe90c" aria-hidden><GlobeIcon size={24} /></span>
              <h2 className="s-54582887">Create your account</h2>
              <small className="u-accent s-97124666">on {where}</small>
              <p className="u-sec s-f14d0ce4">{life.reason} Add your name to start living on {where}.</p>
            </div>
            <label className="u-label s-360ba1d9">Your name
              <input autoFocus value={name} maxLength={60} placeholder="e.g. Asha Rao" onChange={(e) => { setName(e.target.value); setError(null) }} aria-label="Your name" className="input" />
            </label>
            <label className="u-label s-360ba1d9">Country (optional)
              <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country" data-testid="create-account-country" className="select">
                <option value="">World (no country)</option>
                {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{flagOf(c.code)} {c.name}</option>)}
              </select>
            </label>
            {error ? <p role="alert" className="u-bad s-9b0c8c0a">{error}</p> : null}
            <button type="submit" disabled={busy || name.trim().length === 0} data-testid="create-account-submit" className="btn btn-primary s-16000cc0">{busy ? 'Creating…' : 'Create account'}</button>
          </form>
        ) : (
          <div className="u-card u-bd-strong u-sh-lg" style={{ ...cardStyle, gap: 16 }} data-testid="no-life-message">
            <span className="icon-tile u-wash-accent u-accent s-9f3f076a" aria-hidden><PlanetIcon size={24} /></span>
            <h2 className="s-98c471b7">Life is not possible on {where} yet</h2>
            <p className="u-sec s-43a65053">{life.reason}</p>
            <p className="u-sec s-43a65053">You can create your account on Earth, the only world where life is possible for now. Once a settlement is established on {where} and life becomes possible, come back and create your account here.</p>
            <button type="button" data-testid="go-to-earth" onClick={() => { goHome(); onClose() }} className="btn btn-primary s-16000cc0">Go to Earth</button>
          </div>
        )}
      </div>
    </ModalShell>
  )
}
