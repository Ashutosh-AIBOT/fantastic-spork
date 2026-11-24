import React, { useMemo } from 'react'
import type { Company } from '../../../../shared/company-contract'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useProfileStore } from '../../hooks/useProfiles'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { ScopeAgentChat } from '../agents'
import { WorkspaceOverviewPage } from './WorkspaceOverviewPage'
import { WorkspaceProfilePage } from './WorkspaceProfilePage'

const EMPTY_ITEMS: never[] = []

/** Main content area for the dedicated Workspace Card. */
export function WorkspaceCardContent({ activeCompany }: { activeCompany: Company | null }): React.JSX.Element {
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const profiles = useProfileStore((s) => s.profiles)
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)

  const wsProfiles = useMemo(
    () => profiles.filter((p) => !activeCompany || p.companyId === activeCompany.id),
    [profiles, activeCompany]
  )
  const profileIds = useMemo(() => new Set(wsProfiles.map((p) => p.id)), [wsProfiles])
  const wsCards = useMemo(
    () =>
      entries
        .map((e) => e.project)
        .filter(
          (p) =>
            p.workflowStatus !== 'completed' &&
            p.workflowStatus !== 'removed' &&
            p.cardType !== 'smart_ai' &&
            p.cardType !== 'domain_scraper' &&
            ((activeCompany && p.companyId === activeCompany.id) || profileIds.has(p.profileId))
        ),
    [entries, activeCompany, profileIds]
  )

  if (activeTab === 'xomni') {
    return (
      <div data-testid="workspace-card-xomni" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: 20 }}>
        <ScopeAgentChat
          scope="workspace"
          id={activeCompany?.id ?? 'default'}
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
