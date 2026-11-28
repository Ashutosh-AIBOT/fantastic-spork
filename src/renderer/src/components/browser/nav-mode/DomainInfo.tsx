import React from 'react'
import { KNOWLEDGE_DOMAINS, domainByNumber } from '../../../../../shared/knowledge-domains'
import { domainOf, useDomainPick } from '../../../lib/domain-pick'
import { useDashboardStore } from '../../../hooks/useDashboard'

/** Info box for the right sidebar: the knowledge domain of the current card (the current tab works in the same domain), and a list to change it. */
export function DomainInfo(): React.JSX.Element {
  const cardId = useDashboardStore((s) => s.cosmicSelectedCardId)
  const saved = useDomainPick()
  const d = domainByNumber(domainOf(saved, cardId))
  return (
    <div data-testid="domain-info" style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border)' }}>
      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>Domain (card and current tab)</div>
      <div style={{ fontSize: 12, fontWeight: 600, color: d ? 'var(--accent-label)' : 'var(--text-muted)', marginTop: 2 }}>🧭 {d ? `${d.name} · ${d.group}` : 'No domain chosen'}</div>
      {cardId ? (
        <select aria-label="Domain of this card" data-testid="domain-assign" value={d?.n ?? ''} onChange={(e) => saved.pick(cardId, e.target.value === '' ? null : Number(e.target.value))}
          style={{ marginTop: 6, width: '100%', padding: '4px 6px', borderRadius: 6, border: '1px solid var(--surface-2)', background: 'var(--surface-1)', color: 'var(--text)', fontSize: 11.5 }}>
          <option value="">No domain</option>
          {KNOWLEDGE_DOMAINS.map((x) => <option key={x.n} value={x.n}>{x.name}</option>)}
        </select>
      ) : null}
    </div>
  )
}
