import React, { useEffect, useState } from 'react'
import { CARD_TYPES } from '../../../../shared/card-types'
import { buildCardProject, pickCardProfile } from '../../../../shared/create-card'
import type { Profile } from '../../../../shared/types'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useDomainPick } from '../../lib/domain-pick'
import { KNOWLEDGE_DOMAINS } from '../../../../shared/knowledge-domains'

export interface NewCardWindowProps {
  /** The profiles of the current working space. */
  profiles: readonly Profile[]
  activeProfileId: string | null
  companyName?: string
  onClose: () => void
  onCreated: (projectId: string) => void
  onAddProfile?: () => void
}

const field: React.CSSProperties = { width: '100%', padding: '11px 14px', borderRadius: 10, background: '#1e293b', border: '1px solid rgba(255,255,255,0.14)', color: '#f8fafc', fontSize: 14, boxSizing: 'border-box' }

/** The one window that creates a card, from every "add card" button. Freelancing Project is chosen; only a name and an optional domain are asked: the card goes into the profile you are in. */
export function NewCardWindow({ profiles, activeProfileId, companyName, onClose, onCreated, onAddProfile }: NewCardWindowProps): React.JSX.Element {
  const upsert = useDashboardStore((s) => s.upsertProject)
  const syncNow = useDashboardStore((s) => s.syncNow)
  const [name, setName] = useState('')
  const [domain, setDomain] = useState<number | null>(() => useDomainPick.getState().filter)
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
      const card = buildCardProject({ name, profile })
      await upsert(card)
      if (domain !== null) useDomainPick.getState().pick(card.id, domain)
      void syncNow(card.id)
      onCreated(card.id)
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not create the card.') } finally { setBusy(false) }
  }
  return (
    <div className="cosmic-modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-label="Create a card" data-testid="new-card-window" style={{ width: 'min(760px, 94vw)', background: 'linear-gradient(160deg,#101830,#0b1329)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, boxShadow: '0 30px 70px rgba(0,0,0,0.7)', color: '#f8fafc', overflow: 'hidden' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <span style={{ width: 42, height: 42, display: 'grid', placeItems: 'center', fontSize: 20, borderRadius: 10, background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.4)' }} aria-hidden="true">📁</span>
          <div style={{ flex: 1 }}><h3 style={{ margin: 0, fontSize: 18 }}>Create a card</h3><p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#94a3b8' }}>Each card keeps its own session and data, separate from every other card.</p></div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: 18, cursor: 'pointer' }}>✕</button>
        </header>
        {!profile ? (
          <div style={{ padding: '28px 24px', display: 'grid', gap: 14 }} data-testid="new-card-no-profile">
            <h4 style={{ margin: 0, fontSize: 16 }}>Create a profile first</h4>
            <p style={{ margin: 0, color: '#cbd5e1' }}>A card lives inside an Individual profile{companyName ? ` of ${companyName}` : ''}. Create one, then come back to add your card.</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '9px 18px' }} onClick={onClose}>Cancel</button>
              {onAddProfile ? <button type="button" className="cosmic-btn-primary" data-testid="new-card-add-profile" style={{ width: 'auto', padding: '9px 20px' }} onClick={() => { onClose(); onAddProfile() }}>New Profile</button> : null}
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} style={{ padding: '20px 24px', display: 'grid', gap: 16 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', color: '#94a3b8', marginBottom: 8 }}>CARD TYPE</div>
              <div role="radiogroup" aria-label="Card type" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {CARD_TYPES.filter((t) => t.ready).map((t) => (
                  <div key={t.id} role="radio" aria-checked data-testid={`card-type-${t.id}`} style={{ flex: '1 1 260px', padding: '10px 14px', borderRadius: 12, border: `1px solid rgb(${t.accent})`, background: `rgba(${t.accent}, 0.14)` }}>
                    <b>{t.label}</b><div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 3 }}>{t.description}</div>
                  </div>
                ))}
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 11.5, color: '#94a3b8' }}>{CARD_TYPES.filter((t) => !t.ready).length} more card types are coming soon.</p>
            </div>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Card name
              <input autoFocus value={name} maxLength={80} aria-label="Card name" placeholder="e.g. Acme Redesign" onChange={(e) => { setName(e.target.value); setError(null) }} style={field} />
            </label>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Domain (optional)
              <select value={domain ?? ''} aria-label="Domain" data-testid="new-card-domain" onChange={(e) => setDomain(e.target.value === '' ? null : Number(e.target.value))} style={field}>
                <option value="">All Domains</option>
                {KNOWLEDGE_DOMAINS.map((d) => <option key={d.n} value={d.n}>{d.name}</option>)}
              </select>
            </label>
            <p data-testid="new-card-where" style={{ margin: 0, fontSize: 12.5, color: '#94a3b8' }}>In profile: <b style={{ color: '#e2e8f0' }}>{profile.customName || profile.displayName}</b>{companyName ? <> · {companyName}</> : null}</p>
            {error ? <p role="alert" style={{ margin: 0, color: '#f87171', fontSize: 13 }}>{error}</p> : null}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              {!name.trim() ? <span data-testid="new-card-hint" style={{ marginRight: 'auto', fontSize: 12, color: '#F59E0B' }}>Type a card name to continue.</span> : null}
              <button type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '9px 18px' }} onClick={onClose}>Cancel</button>
              <button type="submit" className="cosmic-btn-primary" data-testid="new-card-submit" disabled={busy || !name.trim()} style={{ width: 'auto', padding: '9px 22px', opacity: busy || !name.trim() ? 0.55 : 1 }}>{busy ? 'Creating…' : 'Create card'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
