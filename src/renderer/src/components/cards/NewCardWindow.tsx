import React, { useEffect, useState } from 'react'
import { CardTypeSelect } from './CardTypeSelect'
import type { ProjectCardType } from '../../../../shared/dashboard-contract'
import { pickCardProfile } from '../../../../shared/create-card'
import type { Profile } from '../../../../shared/types'
import { createCard } from '../../lib/create-card'
import { COUNTRIES, flagOf } from '../../../../shared/countries'
import { KNOWLEDGE_DOMAINS } from '../../../../shared/knowledge-domains'

export interface NewCardWindowProps {
  /** The profiles of the current working space. */
  profiles: readonly Profile[]
  activeProfileId: string | null
  companyName?: string
  initialCardType?: ProjectCardType
  onClose: () => void
  onCreated: (projectId: string) => void
  onAddProfile?: () => void
}

/** The one window that creates a card, from every "add card" button. Freelancing Project is chosen; only a name and an optional domain are asked: the card goes into the profile you are in. */
export function NewCardWindow({ profiles, activeProfileId, companyName, initialCardType, onClose, onCreated, onAddProfile }: NewCardWindowProps): React.JSX.Element {
  const [cardType, setCardType] = useState<ProjectCardType>(initialCardType ?? 'freelance')
  const [name, setName] = useState('')
  const [domain, setDomain] = useState<number | null>(null)
  const [country, setCountry] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const profile = pickCardProfile(profiles, activeProfileId)
  // The native Slack / Teams / WhatsApp views draw above the page: hide them while this window is open.
  useEffect(() => { void window.api?.profiles?.setEmbedVisible?.(false); return () => { void window.api?.profiles?.setEmbedVisible?.(true) } }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!profile || !name.trim()) return
    setBusy(true); setError(null)
    try {
      const card = await createCard({ name, profile, domain, country: country || null, cardType })
      onCreated(card.id)
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not create the card.') } finally { setBusy(false) }
  }
  return (
    <div className="cosmic-modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-label="Create a card" data-testid="new-card-window" className="u-s1 u-bd u-sh-lg u-text s-76bdd656">
        <header className="u-bb s-1334d35f">
          <span className="u-wash-accent u-bd-accent-soft s-c2585429" aria-hidden="true">📁</span>
          <div className="s-634a28be"><h3 className="s-5ba2618a">Create a card</h3><p className="u-muted s-4d9583f3">Each card keeps its own session and data, separate from every other card.</p></div>
          <button type="button" onClick={onClose} aria-label="Close" className="u-clear u-bd-0 u-muted s-4f9f6157">✕</button>
        </header>
        {!profile ? (
          <div className="s-46d9d360" data-testid="new-card-no-profile">
            <h4 className="s-52448751">Create a profile first</h4>
            <p className="u-sec s-2a0ca835">A card lives inside an Individual profile{companyName ? ` of ${companyName}` : ''}. Create one, then come back to add your card.</p>
            <div className="s-c28e40dc">
              <button type="button" className="cosmic-btn-secondary s-86ca1bc1" onClick={onClose}>Cancel</button>
              {onAddProfile ? <button type="button" className="cosmic-btn-primary s-c28fbd2d" data-testid="new-card-add-profile" onClick={() => { onClose(); onAddProfile() }}>New Profile</button> : null}
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="s-be7b561d">
            <CardTypeSelect value={cardType} onChange={setCardType} />
            <label className="s-dd14792f">Card name
              <input autoFocus value={name} maxLength={80} aria-label="Card name" placeholder="e.g. Acme Redesign" onChange={(e) => { setName(e.target.value); setError(null) }} className="u-input" />
            </label>
            <label className="s-dd14792f">Domain (optional)
              <select value={domain ?? ''} aria-label="Domain" data-testid="new-card-domain" onChange={(e) => setDomain(e.target.value === '' ? null : Number(e.target.value))} className="u-input">
                <option value="">All Domains</option>
                {KNOWLEDGE_DOMAINS.map((d) => <option key={d.n} value={d.n}>{d.name}</option>)}
              </select>
            </label>
            <label className="s-dd14792f">Country (optional)
              <select value={country} aria-label="Country" data-testid="new-card-country" onChange={(e) => setCountry(e.target.value)} className="u-input">
                <option value="">World (no country)</option>
                {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{flagOf(c.code)} {c.name}</option>)}
              </select>
            </label>
            <p data-testid="new-card-where" className="u-muted s-64b97c84">In profile: <b className="u-text">{profile.customName || profile.displayName}</b>{companyName ? <> · {companyName}</> : null}</p>
            {error ? <p role="alert" className="u-bad s-9b0c8c0a">{error}</p> : null}
            <div className="u-bt s-79435e17">
              {!name.trim() ? <span data-testid="new-card-hint" className="u-warn s-105a791d">Type a card name to continue.</span> : null}
              <button type="button" className="cosmic-btn-secondary s-86ca1bc1" onClick={onClose}>Cancel</button>
              <button type="submit" className="cosmic-btn-primary" data-testid="new-card-submit" disabled={busy || !name.trim()} style={{ width: 'auto', padding: '9px 22px', opacity: busy || !name.trim() ? 0.55 : 1 }}>{busy ? 'Creating…' : 'Create card'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
