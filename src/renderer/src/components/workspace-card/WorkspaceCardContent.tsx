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
      <section className="ws-content is-bare" data-testid="workspace-card-about" style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
        <div style={{ width: 'min(1200px, 100%)', margin: '0 auto', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, display: 'grid', gap: 10 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>🪪 About {wsName}</h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5 }}>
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
      <div style={{ display: 'flex', flexDirection: 'column', flex: '1 1 0%', minHeight: 0 }}>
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
      <section className="ws-content is-bare" style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
        <WorkspaceProfilePage profile={wsProfiles.find((p) => p.id === pid)} cards={wsCards} />
      </section>
    )
  }

  return (
    <section className="ws-content is-bare" style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
      <WorkspaceOverviewPage workspaceName={activeCompany?.name ?? 'Workspace'} profiles={wsProfiles} cards={wsCards} />
    </section>
  )
}
