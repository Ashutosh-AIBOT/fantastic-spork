import React, { useEffect, useMemo, useState } from 'react'
import type { Company } from '../../../../shared/company-contract'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useProfileStore } from '../../hooks/useProfiles'
import { useCosmos } from '../../lib/cosmos'
import { usePersonOn } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { ScopeAgentChat } from '../agents'
import { IdentityOverviewPage } from './IdentityOverviewPage'
import { IdentityWorkspacesPage } from './IdentityWorkspacesPage'

const EMPTY_ITEMS: never[] = []

/** Main content router for the dedicated Planet-User-Identity Card. */
export function IdentityCardContent(): React.JSX.Element {
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const planet = useCosmos((s) => s.path.planet)
  const person = usePersonOn(planet)
  const [companies, setCompanies] = useState<Company[]>([])
  useEffect(() => {
    void window.api?.company?.list?.().then((res) => {
      if (Array.isArray(res)) setCompanies(res)
    }).catch(() => undefined)
  }, [])
  const profiles = useProfileStore((s) => s.profiles)
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)

  const workspaces = useMemo(() => companies.filter((c) => !c.id.startsWith('vp-mc-')), [companies])
  const userCompanies = useMemo(() => companies.filter((c) => c.id.startsWith('vp-mc-')), [companies])
  const userCards = useMemo(
    () =>
      entries
        .map((e) => e.project)
        .filter((p) => p.workflowStatus !== 'completed' && p.workflowStatus !== 'removed' && p.cardType !== 'smart_ai' && p.cardType !== 'domain_scraper'),
    [entries]
  )

  if (activeTab === 'xomni') {
    return (
      <div data-testid="identity-card-xomni" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: 20 }}>
        <ScopeAgentChat
          scope="workspace"
          id={workspaces[0]?.id ?? 'all'}
          title="Observer Xomni"
          hint="Ask across all workspaces, profiles, and project cards of this identity."
          suggestions={['Summarize all 8 working spaces', 'What needs attention across my identity?']}
        />
      </div>
    )
  }

  if (activeTab === 'workspaces') {
    return (
      <section className="ws-content is-bare" style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
        <IdentityWorkspacesPage workspaces={workspaces} profiles={profiles} cards={userCards} />
      </section>
    )
  }

  return (
    <section className="ws-content is-bare" style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
      <IdentityOverviewPage
        personName={person?.name ?? 'Ashutosh'}
        planetId={planet}
        workspaceCount={workspaces.length}
        companyCount={userCompanies.length}
        profileCount={profiles.length}
        cardCount={userCards.length}
      />
    </section>
  )
}
