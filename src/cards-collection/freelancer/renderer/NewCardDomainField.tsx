import React from 'react'
import { KNOWLEDGE_DOMAINS } from '../../../shared/knowledge-domains'
import { useDomainPick } from '../../../renderer/src/lib/domain-pick'

/** The optional domain of a new card (default: All Domains = no domain). */
export function NewCardDomainField({ value, onChange }: { value: number | null; onChange: (domain: number | null) => void }): React.JSX.Element {
  return (
    <div>
      <label htmlFor="new-card-domain" style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>Domain (Optional)</label>
      <select
        id="new-card-domain"
        data-testid="new-card-domain"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: '#1e293b', border: '1px solid rgba(255, 255, 255, 0.12)', color: '#f8fafc', fontSize: '13.5px', outline: 'none', boxSizing: 'border-box' }}
      >
        <option value="">All Domains</option>
        {KNOWLEDGE_DOMAINS.map((d) => <option key={d.n} value={d.n}>{d.name}</option>)}
      </select>
    </div>
  )
}

/** Remember the domain chosen for a just-created card (nothing is stored for All Domains). */
export function assignNewCardDomain(cardId: string, domain: number | null): void {
  if (domain !== null) useDomainPick.getState().pick(cardId, domain)
}
