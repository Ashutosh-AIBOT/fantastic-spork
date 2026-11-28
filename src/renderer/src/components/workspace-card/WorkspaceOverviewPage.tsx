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
    <div data-testid="workspace-overview-page" className="s-549cf686">
      <header className="u-card u-wash-info u-bd-info-soft page-header s-f87cc095">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h16v11H4zM9 8V5h6v3" /></svg>
        </span>
        <div className="s-76cb05bf">
          <h1 data-testid="page-title" className="s-febf4dca">{workspaceName}</h1>
          <p className="u-sec s-dbbc2377">All Profiles inside this workspace and every Project Card nested under each profile.</p>
        </div>
        <button type="button" onClick={() => setTab('xomni')} className="u-bd-accent-soft u-wash-accent u-text actions s-58bde966">
          Open Workspace Xomni
        </button>
      </header>

      <div className="s-35741169">
        <div className="u-card"><div className="u-muted s-aeace3fb">Profiles</div><div className="s-ade0f655">{profiles.length}</div></div>
        <div className="u-card"><div className="u-muted s-aeace3fb">Project Cards</div><div className="s-ade0f655">{cards.length}</div></div>
      </div>

      <section className="u-card">
        <h3 className="s-a270944d">Profiles & Related Cards</h3>
        {profiles.length === 0 ? <p className="u-muted s-2a0ca835">No profiles in this workspace yet.</p> : (
          <div className="s-cd2631e9">
            {profiles.map((pr) => {
              const pCards = cards.filter((c) => c.profileId === pr.id)
              return (
                <div key={pr.id} className="u-s2 u-bd-info-soft s-45fc49ab">
                  <div className="s-962b5bc2">
                    <strong className="u-text s-a428bafc">👤 {pr.displayName}</strong>
                    <button type="button" onClick={() => setTab(`profile:${pr.id}`)} className="u-bd-strong u-hover u-sec s-0e5e5f92">
                      Inspect →
                    </button>
                  </div>
                  {pCards.length > 0 ? (
                    <div className="s-9dde1686">
                      {pCards.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => { closeSpecial(); selectProjectFromNavbar(c.id, c.profileId) }}
                          className="u-bd u-s1 u-text s-d766878f"
                        >
                          <span>📁 {c.name}</span>
                          <span className="u-info s-a1145300">Open →</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="u-muted s-11fcdc57">No project cards in this profile yet.</div>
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
