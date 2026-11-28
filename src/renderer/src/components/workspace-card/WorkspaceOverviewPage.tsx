import React from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'
import { selectProjectFromNavbar } from '../../layout/navbar-project'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { card, muted } from '../smart-ai/person/ui'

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
      <header style={{ ...card, background: 'color-mix(in srgb, var(--info) 10%, var(--surface-1))', border: '1px solid color-mix(in srgb, var(--info) 35%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>🗂️ {workspaceName}</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>All Profiles inside this workspace and every Project Card nested under each profile.</p>
        </div>
        <button type="button" onClick={() => setTab('xomni')} style={{ padding: '8px 16px', borderRadius: 10, border: '1px solid color-mix(in srgb, var(--accent) 50%, transparent)', background: 'color-mix(in srgb, var(--accent) 22%, transparent)', color: 'var(--text)', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
          🪐 Open Workspace Xomni
        </button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div style={card}><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Profiles</div><div style={{ fontSize: 22, fontWeight: 800 }}>{profiles.length}</div></div>
        <div style={card}><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Project Cards</div><div style={{ fontSize: 22, fontWeight: 800 }}>{cards.length}</div></div>
      </div>

      <section style={card}>
        <h3 style={{ margin: 0, fontSize: 17 }}>Profiles & Related Cards</h3>
        {profiles.length === 0 ? <p style={{ color: muted, margin: 0 }}>No profiles in this workspace yet.</p> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
            {profiles.map((pr) => {
              const pCards = cards.filter((c) => c.profileId === pr.id)
              return (
                <div key={pr.id} style={{ padding: 16, borderRadius: 12, background: 'var(--surface-2)', border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)', display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 15, color: 'var(--text)' }}>👤 {pr.displayName}</strong>
                    <button type="button" onClick={() => setTab(`profile:${pr.id}`)} style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--hover)', color: 'var(--text-secondary)', fontSize: 11.5, cursor: 'pointer' }}>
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
                          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-1)', color: 'var(--text)', fontSize: 12.5, cursor: 'pointer', textAlign: 'left' }}
                        >
                          <span>📁 {c.name}</span>
                          <span style={{ fontSize: 11, color: 'var(--info)' }}>Open →</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: muted }}>No project cards in this profile yet.</div>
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
