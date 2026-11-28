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

const field: React.CSSProperties = { width: '100%', padding: '11px 14px', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-strong)', color: 'var(--text)', fontSize: 14, boxSizing: 'border-box' }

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
      <div role="dialog" aria-modal="true" aria-label="Create a card" data-testid="new-card-window" style={{ width: 'min(760px, 94vw)', background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: 16, boxShadow: 'var(--shadow-lg)', color: 'var(--text)', overflow: 'hidden' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 24px', borderBottom: '1px solid var(--border)' }}>
          <span style={{ width: 42, height: 42, display: 'grid', placeItems: 'center', fontSize: 20, borderRadius: 10, background: 'color-mix(in srgb, var(--accent) 20%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)' }} aria-hidden="true">📁</span>
          <div style={{ flex: 1 }}><h3 style={{ margin: 0, fontSize: 18 }}>Create a card</h3><p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>Each card keeps its own session and data, separate from every other card.</p></div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: 18, cursor: 'pointer' }}>✕</button>
        </header>
        {!profile ? (
          <div style={{ padding: '28px 24px', display: 'grid', gap: 14 }} data-testid="new-card-no-profile">
            <h4 style={{ margin: 0, fontSize: 16 }}>Create a profile first</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>A card lives inside an Individual profile{companyName ? ` of ${companyName}` : ''}. Create one, then come back to add your card.</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '9px 18px' }} onClick={onClose}>Cancel</button>
              {onAddProfile ? <button type="button" className="cosmic-btn-primary" data-testid="new-card-add-profile" style={{ width: 'auto', padding: '9px 20px' }} onClick={() => { onClose(); onAddProfile() }}>New Profile</button> : null}
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} style={{ padding: '20px 24px', display: 'grid', gap: 16 }}>
            <CardTypeSelect value={cardType} onChange={setCardType} />
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Card name
              <input autoFocus value={name} maxLength={80} aria-label="Card name" placeholder="e.g. Acme Redesign" onChange={(e) => { setName(e.target.value); setError(null) }} style={field} />
            </label>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Domain (optional)
              <select value={domain ?? ''} aria-label="Domain" data-testid="new-card-domain" onChange={(e) => setDomain(e.target.value === '' ? null : Number(e.target.value))} style={field}>
                <option value="">All Domains</option>
                {KNOWLEDGE_DOMAINS.map((d) => <option key={d.n} value={d.n}>{d.name}</option>)}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Country (optional)
              <select value={country} aria-label="Country" data-testid="new-card-country" onChange={(e) => setCountry(e.target.value)} style={field}>
                <option value="">World (no country)</option>
                {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{flagOf(c.code)} {c.name}</option>)}
              </select>
            </label>
            <p data-testid="new-card-where" style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>In profile: <b style={{ color: 'var(--text)' }}>{profile.customName || profile.displayName}</b>{companyName ? <> · {companyName}</> : null}</p>
            {error ? <p role="alert" style={{ margin: 0, color: 'var(--danger)', fontSize: 13 }}>{error}</p> : null}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
              {!name.trim() ? <span data-testid="new-card-hint" style={{ marginRight: 'auto', fontSize: 12, color: 'var(--warning)' }}>Type a card name to continue.</span> : null}
              <button type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '9px 18px' }} onClick={onClose}>Cancel</button>
              <button type="submit" className="cosmic-btn-primary" data-testid="new-card-submit" disabled={busy || !name.trim()} style={{ width: 'auto', padding: '9px 22px', opacity: busy || !name.trim() ? 0.55 : 1 }}>{busy ? 'Creating…' : 'Create card'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
