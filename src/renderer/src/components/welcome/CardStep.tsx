import React, { useState } from 'react'
import type { Company } from '../../../../shared/company-contract'
import { pickCardProfile } from '../../../../shared/create-card'
import { KNOWLEDGE_DOMAINS } from '../../../../shared/knowledge-domains'
import type { Profile } from '../../../../shared/types'
import { createCard } from '../../lib/create-card'
import { CardTypeSelect } from '../cards/CardTypeSelect'
import type { ProjectCardType } from '../../../../shared/dashboard-contract'
import { useWelcomeUi } from './use-welcome'

export interface CardStepProps { profiles: readonly Profile[]; activeProfileId: string | null; workspace: Company | null }

/** Step 6: add the first card in your current profile, or skip it. Only a name and an optional domain are asked. */
export function CardStep({ profiles, activeProfileId, workspace }: CardStepProps): React.JSX.Element {
  const set = useWelcomeUi((s) => s.set)
  const profile = pickCardProfile(profiles, activeProfileId)
  const [cardType, setCardType] = useState<ProjectCardType>('freelance')
  const [name, setName] = useState('')
  const [domain, setDomain] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!profile || !name.trim()) return
    setBusy(true); setError(null)
    try { await createCard({ name, profile, domain, cardType }); set({ tail: 'done' }) } catch (err) { setError(err instanceof Error ? err.message : 'Could not create the card.') } finally { setBusy(false) }
  }
  return (
    <div className="welcome-card" data-testid="welcome-card-step">
      <h2>Add your first card</h2>
      <p className="welcome-lead">A card is one project with its own dashboard, Slack, Teams and WhatsApp, kept apart from every other card.{profile ? <> It will go into <b>{profile.customName || profile.displayName}</b>{workspace ? <> in <b>{workspace.name}</b></> : null}.</> : null}</p>
      <form onSubmit={(e) => void submit(e)} className="welcome-form">
        <CardTypeSelect value={cardType} onChange={setCardType} />
        <label>Card name
          <input autoFocus value={name} maxLength={80} aria-label="Card name" placeholder="e.g. Acme Redesign" onChange={(e) => { setName(e.target.value); setError(null) }} />
        </label>
        <label>Domain (optional)
          <select value={domain ?? ''} aria-label="Domain" onChange={(e) => setDomain(e.target.value === '' ? null : Number(e.target.value))} className="welcome-select">
            <option value="">All Domains</option>
            {KNOWLEDGE_DOMAINS.map((d) => <option key={d.n} value={d.n}>{d.name}</option>)}
          </select>
        </label>
        {error ? <p role="alert" className="welcome-error">{error}</p> : null}
        <div className="welcome-actions">
          <button type="button" className="welcome-secondary" data-testid="welcome-card-skip" onClick={() => set({ tail: 'done' })}>Skip for now</button>
          <button type="submit" className="welcome-primary" data-testid="welcome-card-submit" disabled={busy || !profile || !name.trim()}>{busy ? 'Creating…' : 'Create card'}</button>
        </div>
      </form>
    </div>
  )
}
