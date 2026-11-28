import React from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'
import { useActiveCompanyId } from '../../lib/active-company'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { switchTo } from '../../lib/switch'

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
      <header className="u-card page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h16v11H4zM9 8V5h6v3" /></svg>
        </span>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>All Working Spaces ({workspaces.length})</h1>
          <p className="u-muted" style={{ margin: '2px 0 0', fontSize: 13 }}>Click any Working Space to open its dedicated Workspace Card with all nested profiles and cards.</p>
        </div>
      </header>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
        {workspaces.map((ws) => {
          const pCount = profiles.filter((p) => p.companyId === ws.id).length
          const cCount = cards.filter((c) => c.companyId === ws.id).length
          return (
            <div key={ws.id} className="u-card u-s2 u-bd-info-soft" style={{ gap: 10 }}>
              <strong className="u-text" style={{ fontSize: 16 }}>🗂️ {ws.name}</strong>
              <div className="u-muted" style={{ fontSize: 12.5 }}>👤 {pCount} profiles · 📁 {cCount} cards</div>
              <button
                type="button"
                onClick={() => {
                  useActiveCompanyId.setState({ id: ws.id })
                  void switchTo({ mode: 'company' })
                  openWorkspaceCard('overview')
                }}
                className="u-bd-info-soft u-wash-info u-text" style={{ justifySelf: 'start', padding: '7px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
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
