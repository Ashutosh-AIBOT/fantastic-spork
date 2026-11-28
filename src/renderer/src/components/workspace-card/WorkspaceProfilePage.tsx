import React from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'
import { selectProjectFromNavbar } from '../../layout/navbar-project'
import { useSpecialCardUi } from '../../lib/special-card-ui'

/** Detail page for one Profile inside the Workspace Card, showing its connection status and all related Project Cards. */
export function WorkspaceProfilePage({
  profile,
  cards
}: {
  profile: Profile | undefined
  cards: readonly DashboardProject[]
}): React.JSX.Element {
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)
  if (!profile) return <p className="u-muted">Profile not found in this workspace.</p>

  const pCards = cards.filter((c) => c.profileId === profile.id)

  return (
    <div data-testid={`workspace-profile-page-${profile.id}`} className="s-549cf686">
      <header className="u-card page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" /></svg>
        </span>
        <div>
          <h1 className="s-bc031727">{profile.displayName}</h1>
          <p className="u-muted s-dbbc2377">
            Google: {profile.googleAuthStatus} · Slack: {profile.apps.slack.sessionStatus} · Teams: {profile.apps.teams.sessionStatus} · WhatsApp: {profile.apps.whatsapp.sessionStatus}
          </p>
        </div>
      </header>
      <section className="u-card">
        <h3 className="s-a270944d">Project Cards ({pCards.length})</h3>
        {pCards.length === 0 ? <p className="u-muted s-2a0ca835">No project cards under this profile yet.</p> : (
          <div className="s-4da68dfc">
            {pCards.map((c) => (
              <div key={c.id} className="u-s2 u-bd s-fb08afd1">
                <strong className="u-text s-a428bafc">📁 {c.name}</strong>
                <button type="button" onClick={() => { closeSpecial(); selectProjectFromNavbar(c.id, c.profileId) }} className="u-bd-info-soft u-wash-info u-text s-89fb9e33">
                  Open Card →
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
