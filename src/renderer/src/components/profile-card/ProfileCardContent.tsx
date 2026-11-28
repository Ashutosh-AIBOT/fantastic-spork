import React from 'react'
import { CardCommonPage, isCommonTab } from '../smart-ai'
import { BASE_CARD_LEVELS } from '../../../../shared/card-levels'
import { cardLabel } from '../../../../shared/card-label'
import { isProfileHomeCard, isProfileHomeId } from '../../../../shared/profile-home'
import type { Profile } from '../../../../shared/types'
import { useProfileStore } from '../../hooks/useProfiles'
import { useActiveUserCards } from '../../lib/card-data'
import { openProfileHomeForProfile } from '../../lib/profile-home-open'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { CardXomniView } from '../cards/CardShell'
import { LiveAgentTabView } from '../cards/LiveAgentTabView'

const muted = 'var(--text-muted)'
const card: React.CSSProperties = {
  background: 'var(--surface-2)',
  border: '1px solid var(--border)',
  borderRadius: 14,
  padding: 18,
  display: 'grid',
  gap: 12
}

interface ProfileCardContentProps {
  activeProfile?: Profile | null
  overrideTab?: string
}

/** Main content view for the dedicated L10 Profile Card (Overview, About, Dashboard, Xomni, Exit). */
export function ProfileCardContent({ activeProfile, overrideTab }: ProfileCardContentProps): React.JSX.Element {
  const storeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)
  const profiles = useProfileStore((s) => s.profiles)
  const activeProfileId = useProfileStore((s) => s.activeProfileId)
  const profile = activeProfile ?? profiles.find((p) => p.id === activeProfileId) ?? null
  const activeTab = overrideTab ?? storeTab
  const allCards = useActiveUserCards()
  const profileCards = allCards.filter((c) => !isProfileHomeId(c.id) && !isProfileHomeCard(c) && (!profile || c.profileId === profile.id))
  const name = profile ? (profile.customName || profile.displayName) : 'Profile'
  const meta = BASE_CARD_LEVELS.L10

  if (isCommonTab(activeTab)) return <CardCommonPage tab={activeTab} />
  if (activeTab === 'hermes' || activeTab === 'paperclip' || activeTab === 'openclaw') {
    return <LiveAgentTabView agent={activeTab} cardId={`l10:${profile?.id ?? 'profile'}`} entityName={name} />
  }

  if (activeTab === 'xomni') {
    return (
      <CardXomniView
        testId="profile-card-xomni"
        level="L10"
        id={`l10:${profile?.id ?? 'profile'}`}
        title={`${name} · Profile Xomni`}
        hint={`Ask across ${name}'s Profile Home and ${profileCards.length} project card(s).`}
        suggestions={[`Summarize ${name}'s project cards`, 'What needs attention in this profile?']}
      />
    )
  }

  return (
    <section className="ws-content is-bare" data-testid="profile-card-page" style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
      <div style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
        <header style={{ ...card, background: 'color-mix(in srgb, var(--accent) 10%, var(--surface-1))', border: `1px solid color-mix(in srgb, var(--accent) 38%, transparent)`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>
              {meta.icon} L10 · Profile Card: {name}
            </h1>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
              Inherits {meta.name} ({meta.title}) · {profileCards.length} L12 Project Card(s) & 1 L11 Profile Home.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => { closeSpecial(); void openProfileHomeForProfile(profile) }} style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid color-mix(in srgb, var(--success) 50%, transparent)', background: 'color-mix(in srgb, var(--success) 20%, transparent)', color: 'var(--text)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
              🏠 Open L11 Profile Home
            </button>
            <button type="button" onClick={() => setTab('xomni')} style={{ padding: '8px 14px', borderRadius: 10, border: `1px solid color-mix(in srgb, var(--accent) 50%, transparent)`, background: `color-mix(in srgb, var(--accent) 22%, transparent)`, color: 'var(--text)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
              🤖 Open Profile Xomni
            </button>
            <button type="button" onClick={() => closeSpecial()} style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid var(--border-strong)', background: 'var(--surface-2)', color: 'var(--text-secondary)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
              ↩️ Exit
            </button>
          </div>
        </header>

        {activeTab === 'about' ? (
          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>📖 About {name}</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5 }}>
              {meta.description} Every L10 Profile houses an L11 Profile Home and L12 Project Cards.
            </p>
          </section>
        ) : activeTab === 'dashboard' ? (
          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>📊 {name} Dashboard</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>{profileCards.length}</div>
                <div style={{ fontSize: 12, color: muted }}>L12 Project Cards</div>
              </div>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>{profile?.companyId || 'Workspace'}</div>
                <div style={{ fontSize: 12, color: muted }}>L9 Parent Workspace</div>
              </div>
            </div>
          </section>
        ) : (
          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>L12 Project Cards ({profileCards.length})</h3>
            {profileCards.length === 0 ? (
              <p style={{ margin: 0, color: muted, fontSize: 13 }}>No L12 project cards in this profile yet.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {profileCards.map((p) => (
                  <div key={p.id} style={{ padding: 12, borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                    <strong style={{ fontSize: 14, color: 'var(--text)' }}>📁 {cardLabel(p) || 'Project'}</strong>
                    <div style={{ fontSize: 11.5, color: muted, marginTop: 4 }}>{p.cardType || 'project'}</div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </section>
  )
}
