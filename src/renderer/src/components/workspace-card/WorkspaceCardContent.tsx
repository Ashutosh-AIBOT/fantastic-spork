import React, { useMemo } from 'react'
import { CardCommonPage, isCommonTab } from '../smart-ai'
import type { Company } from '../../../../shared/company-contract'
import { profileKind } from '../../../../shared/contracts/profiles'
import { useProfileStore } from '../../hooks/useProfiles'
import { useActiveUserCards } from '../../lib/card-data'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { ObserverStrip } from './ObserverStrip'
import { CardXomniView } from '../cards/CardShell'
import { LiveAgentTabView } from '../cards/LiveAgentTabView'
import { WorkspaceOverviewPage } from './WorkspaceOverviewPage'
import { WorkspaceProfilePage } from './WorkspaceProfilePage'

interface WorkspaceCardContentProps {
  activeCompany: Company | null
  overrideTab?: string
}

/** Main content area for the dedicated Workspace Card. */
export function WorkspaceCardContent({ activeCompany, overrideTab }: WorkspaceCardContentProps): React.JSX.Element {
  const storeTab = useSpecialCardUi((s) => s.activeTab)
  const activeTab = overrideTab ?? storeTab
  const profiles = useProfileStore((s) => s.profiles)
  const allUserCards = useActiveUserCards()

  const wsProfiles = useMemo(
    () => profiles.filter((p) => profileKind(p) !== 'observer' && (!activeCompany || p.companyId === activeCompany.id)),
    [profiles, activeCompany]
  )
  const profileIds = useMemo(() => new Set(wsProfiles.map((p) => p.id)), [wsProfiles])
  const wsCards = useMemo(
    () =>
      allUserCards.filter(
        (p) => (activeCompany && p.companyId === activeCompany.id) || profileIds.has(p.profileId)
      ),
    [allUserCards, activeCompany, profileIds]
  )

  const wsName = activeCompany?.name ?? 'Workspace'

  if (isCommonTab(activeTab)) return <CardCommonPage tab={activeTab} />
  if (activeTab === 'about') {
    return (
      <section className="ws-content is-bare s-2372ee4c" data-testid="workspace-card-about">
        <div className="u-s2 u-bd s-ad6824da">
          <div className="page-header">
            <span className="icon-tile" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h16v11H4zM9 8V5h6v3" /></svg>
            </span>
            <h1 className="s-bc031727">About {wsName}</h1>
          </div>
          <p className="u-sec s-e5fd770e">
            L9 Workspace / Company · {wsProfiles.length} Profile(s) and {wsCards.length} Project Card(s). Workspace Observer lives in Smart AI → Xomni.
          </p>
        </div>
      </section>
    )
  }

  if (activeTab === 'hermes' || activeTab === 'paperclip' || activeTab === 'openclaw') {
    return <LiveAgentTabView agent={activeTab} cardId={`l9:${activeCompany?.id ?? 'default'}`} entityName={wsName} />
  }

  if (activeTab === 'xomni') {
    // Observer = Xomni: what it watches on top, then the chat with it, all inside this card.
    return (
      <div className="s-50e1e740" style={{ display: 'flex', flexDirection: 'column', flex: '1 1 0%', minHeight: 0, height: '100%', gap: 0, padding: 0 }}>
      <ObserverStrip />
      <CardXomniView
        testId="workspace-card-xomni"
        level="L9"
        scope="workspace"
        id={`l9:${activeCompany?.id ?? 'default'}`}
        title={`${activeCompany?.name ?? 'Workspace'} Xomni`}
        hint="Ask about all profiles and project cards inside this workspace."
        suggestions={['Summarize all profiles in this workspace', 'Which cards need attention?']}
      />
      </div>
    )
  }

  if (activeTab.startsWith('profile:')) {
    const pid = activeTab.slice('profile:'.length)
    return (
      <section className="ws-content is-bare s-2372ee4c">
        <WorkspaceProfilePage profile={wsProfiles.find((p) => p.id === pid)} cards={wsCards} />
      </section>
    )
  }

  return (
    <section className="ws-content is-bare s-2372ee4c">
      <WorkspaceOverviewPage workspaceName={activeCompany?.name ?? 'Workspace'} profiles={wsProfiles} cards={wsCards} />
    </section>
  )
}
