import React, { useMemo } from 'react'
import type { Company } from '../../../../shared/company-contract'
import { profileKind } from '../../../../shared/contracts/profiles'
import { useProfileStore } from '../../hooks/useProfiles'
import { useActiveUserCards } from '../../lib/card-data'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { CardXomniView } from '../cards/CardShell'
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

  if (activeTab === 'xomni') {
    return (
      <CardXomniView
        testId="workspace-card-xomni"
        scope="workspace"
        id={activeCompany?.id ?? 'default'}
        title={`${activeCompany?.name ?? 'Workspace'} Xomni`}
        hint="Ask about all profiles and project cards inside this workspace."
        suggestions={['Summarize all profiles in this workspace', 'Which cards need attention?']}
      />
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
