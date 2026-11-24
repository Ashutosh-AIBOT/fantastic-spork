import React from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'
import { useActiveCompanyId } from '../../lib/active-company'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { switchTo } from '../../lib/switch'
import { card, muted } from '../smart-ai/person/ui'

/** Lists all Working Spaces under the active Planet-User-Identity, each opening its dedicated Workspace Card. */
export function IdentityWorkspacesPage({
  workspaces,
  profiles,
  cards
}: {
  workspaces: readonly Company[]
  profiles: readonly Profile[]
  cards: readonly DashboardProject[]
}): React.JSX.Element {
  const openWorkspaceCard = useSpecialCardUi((s) => s.openWorkspaceCard)

  return (
    <div data-testid="identity-workspaces-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header style={card}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>🏙️ All Working Spaces ({workspaces.length})</h1>
        <p style={{ margin: '4px 0 0', color: muted, fontSize: 13 }}>Click any Working Space to open its dedicated Workspace Card with all nested profiles and cards.</p>
      </header>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
        {workspaces.map((ws) => {
          const pCount = profiles.filter((p) => p.companyId === ws.id).length
          const cCount = cards.filter((c) => c.companyId === ws.id).length
          return (
            <div key={ws.id} style={{ ...card, background: 'rgba(15,23,42,0.78)', border: '1px solid rgba(59,130,246,0.3)', gap: 10 }}>
              <strong style={{ fontSize: 16, color: '#f8fafc' }}>🗂️ {ws.name}</strong>
              <div style={{ fontSize: 12.5, color: muted }}>👤 {pCount} profiles · 📁 {cCount} cards</div>
              <button
                type="button"
                onClick={() => {
                  useActiveCompanyId.setState({ id: ws.id })
                  void switchTo({ mode: 'company' })
                  openWorkspaceCard('overview')
                }}
                style={{ justifySelf: 'start', padding: '7px 14px', borderRadius: 8, border: '1px solid rgba(59,130,246,0.45)', background: 'rgba(59,130,246,0.18)', color: '#f8fafc', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
              >
                Open Workspace Card →
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
