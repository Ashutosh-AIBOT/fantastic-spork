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
    <section className="ws-content is-bare s-2372ee4c" data-testid="profile-card-page">
      <div className="s-549cf686">
        <header className="u-card u-wash-accent u-bd-accent-soft page-header s-f87cc095">
          <span className="icon-tile" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" /></svg>
          </span>
          <div className="s-76cb05bf">
            <h1 data-testid="page-title" className="s-febf4dca">
              L10 · Profile Card: {name}
            </h1>
            <p className="u-sec s-dbbc2377">
              Inherits {meta.name} ({meta.title}) · {profileCards.length} L12 Project Card(s) & 1 L11 Profile Home.
            </p>
          </div>
          <div className="actions s-aea80b72">
            <button type="button" onClick={() => { closeSpecial(); void openProfileHomeForProfile(profile) }} className="u-bd-ok-soft u-wash-ok u-text s-fb617c92">
              Open L11 Profile Home
            </button>
            <button type="button" onClick={() => setTab('xomni')} className="u-bd-accent-soft u-wash-accent u-text s-fb617c92">
              Open Profile Xomni
            </button>
            <button type="button" onClick={() => closeSpecial()} className="u-bd-strong u-s2 u-sec s-fb617c92">
              ↩️ Exit
            </button>
          </div>
        </header>

        {activeTab === 'about' ? (
          <section className="u-card u-s2 s-dd156bf3">
            <h3 className="s-a270944d">📖 About {name}</h3>
            <p className="u-sec s-e5fd770e">
              {meta.description} Every L10 Profile houses an L11 Profile Home and L12 Project Cards.
            </p>
          </section>
        ) : activeTab === 'dashboard' ? (
          <section className="u-card u-s2 s-dd156bf3">
            <h3 className="s-a270944d">📊 {name} Dashboard</h3>
            <div className="s-846dd407">
              <div className="u-s2 u-bd s-506fb344">
                <div className="u-text s-168040f6">{profileCards.length}</div>
                <div className="u-muted s-11fcdc57">L12 Project Cards</div>
              </div>
              <div className="u-s2 u-bd s-506fb344">
                <div className="u-text s-168040f6">{profile?.companyId || 'Workspace'}</div>
                <div className="u-muted s-11fcdc57">L9 Parent Workspace</div>
              </div>
            </div>
          </section>
        ) : (
          <section className="u-card u-s2 s-dd156bf3">
            <h3 className="s-a270944d">L12 Project Cards ({profileCards.length})</h3>
            {profileCards.length === 0 ? (
              <p className="u-muted s-9b0c8c0a">No L12 project cards in this profile yet.</p>
            ) : (
              <div className="s-07eec17f">
                {profileCards.map((p) => (
                  <div key={p.id} className="u-s2 u-bd s-506fb344">
                    <strong className="u-text s-05854e51">📁 {cardLabel(p) || 'Project'}</strong>
                    <div className="u-muted s-650dc4c8">{p.cardType || 'project'}</div>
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
