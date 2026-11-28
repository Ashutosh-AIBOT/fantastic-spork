import React from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'
import { selectProjectFromNavbar } from '../../layout/navbar-project'
import { useSpecialCardUi } from '../../lib/special-card-ui'

/** Overview page of the dedicated Workspace Card: shows KPIs, all Profiles in the workspace, and each profile's Project Cards. */
export function WorkspaceOverviewPage({
  workspaceName,
  profiles,
  cards
}: {
  workspaceName: string
  profiles: readonly Profile[]
  cards: readonly DashboardProject[]
}): React.JSX.Element {
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)

  return (
    <div data-testid="workspace-overview-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header className="u-card u-wash-info u-bd-info-soft page-header" style={{ flexWrap: 'wrap', gap: 16 }}>
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h16v11H4zM9 8V5h6v3" /></svg>
        </span>
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>{workspaceName}</h1>
          <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13 }}>All Profiles inside this workspace and every Project Card nested under each profile.</p>
        </div>
        <button type="button" onClick={() => setTab('xomni')} className="u-bd-accent-soft u-wash-accent u-text actions" style={{ padding: '8px 16px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
          Open Workspace Xomni
        </button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Profiles</div><div style={{ fontSize: 22, fontWeight: 800 }}>{profiles.length}</div></div>
        <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Project Cards</div><div style={{ fontSize: 22, fontWeight: 800 }}>{cards.length}</div></div>
      </div>

      <section className="u-card">
        <h3 style={{ margin: 0, fontSize: 17 }}>Profiles & Related Cards</h3>
        {profiles.length === 0 ? <p className="u-muted" style={{ margin: 0 }}>No profiles in this workspace yet.</p> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
            {profiles.map((pr) => {
              const pCards = cards.filter((c) => c.profileId === pr.id)
              return (
                <div key={pr.id} className="u-s2 u-bd-info-soft" style={{ padding: 16, borderRadius: 12, display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong className="u-text" style={{ fontSize: 15 }}>👤 {pr.displayName}</strong>
                    <button type="button" onClick={() => setTab(`profile:${pr.id}`)} className="u-bd-strong u-hover u-sec" style={{ padding: '4px 10px', borderRadius: 8, fontSize: 11.5, cursor: 'pointer' }}>
                      Inspect →
                    </button>
                  </div>
                  {pCards.length > 0 ? (
                    <div style={{ display: 'grid', gap: 6 }}>
                      {pCards.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => { closeSpecial(); selectProjectFromNavbar(c.id, c.profileId) }}
                          className="u-bd u-s1 u-text" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 10px', borderRadius: 8, fontSize: 12.5, cursor: 'pointer', textAlign: 'left' }}
                        >
                          <span>📁 {c.name}</span>
                          <span className="u-info" style={{ fontSize: 11 }}>Open →</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="u-muted" style={{ fontSize: 12 }}>No project cards in this profile yet.</div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
