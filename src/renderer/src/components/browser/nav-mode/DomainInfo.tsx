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
    <div data-testid="domain-info" className="u-s1 u-bd" style={{ padding: '8px 10px', borderRadius: 8 }}>
      <div className="u-muted" style={{ fontSize: 10, fontWeight: 600 }}>Domain (card and current tab)</div>
      <div className={[(d ? 'u-accent' : 'u-muted')].filter(Boolean).join(' ')} style={{ fontSize: 12, fontWeight: 600, marginTop: 2 }}>🧭 {d ? `${d.name} · ${d.group}` : 'No domain chosen'}</div>
      {cardId ? (
        <select aria-label="Domain of this card" data-testid="domain-assign" value={d?.n ?? ''} onChange={(e) => saved.pick(cardId, e.target.value === '' ? null : Number(e.target.value))}
          className="u-dyn-bd u-s1 u-text" style={{ marginTop: 6, width: '100%', padding: '4px 6px', borderRadius: 6, '--dyn-bd': '1px solid var(--surface-2)', fontSize: 11.5 }}>
          <option value="">No domain</option>
          {KNOWLEDGE_DOMAINS.map((x) => <option key={x.n} value={x.n}>{x.name}</option>)}
        </select>
      ) : null}
    </div>
  )
}
