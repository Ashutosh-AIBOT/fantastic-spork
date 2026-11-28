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
        <header className="u-card u-wash-accent u-bd-accent-soft page-header" style={{ flexWrap: 'wrap', gap: 16 }}>
          <span className="icon-tile" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" /></svg>
          </span>
          <div style={{ flex: '1 1 220px', minWidth: 0 }}>
            <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>
              L10 · Profile Card: {name}
            </h1>
            <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13 }}>
              Inherits {meta.name} ({meta.title}) · {profileCards.length} L12 Project Card(s) & 1 L11 Profile Home.
            </p>
          </div>
          <div className="actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => { closeSpecial(); void openProfileHomeForProfile(profile) }} className="u-bd-ok-soft u-wash-ok u-text" style={{ padding: '8px 14px', borderRadius: 10, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
              Open L11 Profile Home
            </button>
            <button type="button" onClick={() => setTab('xomni')} className="u-bd-accent-soft u-wash-accent u-text" style={{ padding: '8px 14px', borderRadius: 10, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
              Open Profile Xomni
            </button>
            <button type="button" onClick={() => closeSpecial()} className="u-bd-strong u-s2 u-sec" style={{ padding: '8px 14px', borderRadius: 10, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
              ↩️ Exit
            </button>
          </div>
        </header>

        {activeTab === 'about' ? (
          <section className="u-card u-s2" style={{ borderRadius: 14, padding: 18, gap: 12 }}>
            <h3 style={{ margin: 0, fontSize: 17 }}>📖 About {name}</h3>
            <p className="u-sec" style={{ margin: 0, fontSize: 13.5 }}>
              {meta.description} Every L10 Profile houses an L11 Profile Home and L12 Project Cards.
            </p>
          </section>
        ) : activeTab === 'dashboard' ? (
          <section className="u-card u-s2" style={{ borderRadius: 14, padding: 18, gap: 12 }}>
            <h3 style={{ margin: 0, fontSize: 17 }}>📊 {name} Dashboard</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              <div className="u-s2 u-bd" style={{ padding: 12, borderRadius: 10 }}>
                <div className="u-text" style={{ fontSize: 18, fontWeight: 800 }}>{profileCards.length}</div>
                <div className="u-muted" style={{ fontSize: 12 }}>L12 Project Cards</div>
              </div>
              <div className="u-s2 u-bd" style={{ padding: 12, borderRadius: 10 }}>
                <div className="u-text" style={{ fontSize: 18, fontWeight: 800 }}>{profile?.companyId || 'Workspace'}</div>
                <div className="u-muted" style={{ fontSize: 12 }}>L9 Parent Workspace</div>
              </div>
            </div>
          </section>
        ) : (
          <section className="u-card u-s2" style={{ borderRadius: 14, padding: 18, gap: 12 }}>
            <h3 style={{ margin: 0, fontSize: 17 }}>L12 Project Cards ({profileCards.length})</h3>
            {profileCards.length === 0 ? (
              <p className="u-muted" style={{ margin: 0, fontSize: 13 }}>No L12 project cards in this profile yet.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {profileCards.map((p) => (
                  <div key={p.id} className="u-s2 u-bd" style={{ padding: 12, borderRadius: 10 }}>
                    <strong className="u-text" style={{ fontSize: 14 }}>📁 {cardLabel(p) || 'Project'}</strong>
                    <div className="u-muted" style={{ fontSize: 11.5, marginTop: 4 }}>{p.cardType || 'project'}</div>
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
