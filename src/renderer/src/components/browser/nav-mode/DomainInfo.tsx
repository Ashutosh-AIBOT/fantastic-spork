import React from 'react'
import { domainByNumber } from '../../../../../shared/knowledge-domains'
import { domainOf, useDomainPick } from '../../../lib/domain-pick'
import { useDashboardStore } from '../../../hooks/useDashboard'

/** Info box for the right sidebar: the knowledge domain of the current project card (the current tab works in the same domain). */
export function DomainInfo(): React.JSX.Element {
  const cardId = useDashboardStore((s) => s.cosmicSelectedCardId)
  const saved = useDomainPick()
  const d = domainByNumber(domainOf(saved, cardId))
  return (
    <div data-testid="domain-info" style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
      <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Domain (card and current tab)</div>
      <div style={{ fontSize: 12, fontWeight: 600, color: d ? '#a5b4fc' : '#64748b', marginTop: 2 }}>🧭 {d ? `${d.name} · ${d.group}` : 'No domain chosen'}</div>
    </div>
  )
}
