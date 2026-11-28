import React from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'
import { selectProjectFromNavbar } from '../../layout/navbar-project'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { card, muted } from '../smart-ai/person/ui'

/** Detail page for one Profile inside the Workspace Card, showing its connection status and all related Project Cards. */
export function WorkspaceProfilePage({
  profile,
  cards
}: {
  profile: Profile | undefined
  cards: readonly DashboardProject[]
}): React.JSX.Element {
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)
  if (!profile) return <p style={{ color: muted }}>Profile not found in this workspace.</p>

  const pCards = cards.filter((c) => c.profileId === profile.id)

  return (
    <div data-testid={`workspace-profile-page-${profile.id}`} style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header style={card}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>👤 {profile.displayName}</h1>
        <p style={{ margin: '4px 0 0', color: muted, fontSize: 13 }}>
          Google: {profile.googleAuthStatus} · Slack: {profile.apps.slack.sessionStatus} · Teams: {profile.apps.teams.sessionStatus} · WhatsApp: {profile.apps.whatsapp.sessionStatus}
        </p>
      </header>
      <section style={card}>
        <h3 style={{ margin: 0, fontSize: 17 }}>Project Cards ({pCards.length})</h3>
        {pCards.length === 0 ? <p style={{ color: muted, margin: 0 }}>No project cards under this profile yet.</p> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
            {pCards.map((c) => (
              <div key={c.id} style={{ padding: 14, borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border)', display: 'grid', gap: 8 }}>
                <strong style={{ fontSize: 15, color: 'var(--text)' }}>📁 {c.name}</strong>
                <button type="button" onClick={() => { closeSpecial(); selectProjectFromNavbar(c.id, c.profileId) }} style={{ justifySelf: 'start', padding: '6px 12px', borderRadius: 8, border: '1px solid color-mix(in srgb, var(--info) 45%, transparent)', background: 'color-mix(in srgb, var(--info) 18%, transparent)', color: 'var(--text)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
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
