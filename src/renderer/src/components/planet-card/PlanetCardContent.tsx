import React, { useEffect, useMemo, useState } from 'react'
import { planetsOf } from '../../../../shared/cosmos'
import type { Company } from '../../../../shared/company-contract'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useProfileStore } from '../../hooks/useProfiles'
import { useCosmos, type ObservatoryView } from '../../lib/cosmos'
import { usePeople } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { ScopeAgentChat } from '../agents'
import { PlaceCardContent } from '../place-card'
import { PlanetDashboardPage } from './PlanetDashboardPage'
import { PlanetAboutPage, PlanetGrowthPage, PlanetIdentitiesPage } from './PlanetInfoPages'

const EMPTY_ITEMS: never[] = []

/** Main content router for the dedicated Planet Card. */
export function PlanetCardContent(): React.JSX.Element {
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const { system, planet } = useCosmos((s) => s.path)
  const planetName = planetsOf(system).find((p) => p.id === planet)?.name ?? 'Earth'
  const allPeople = usePeople((s) => s.people)
  const peopleOnPlanet = useMemo(() => allPeople.filter((p) => p.planetId === planet), [allPeople, planet])

  const [companies, setCompanies] = useState<Company[]>([])
  useEffect(() => {
    void window.api?.company?.list?.().then((res) => { if (Array.isArray(res)) setCompanies(res) }).catch(() => undefined)
  }, [])
  const profiles = useProfileStore((s) => s.profiles)
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  const userCards = useMemo(
    () => entries.map((e) => e.project).filter((p) => p.workflowStatus !== 'completed' && p.workflowStatus !== 'removed' && p.cardType !== 'smart_ai' && p.cardType !== 'domain_scraper'),
    [entries]
  )

  if (activeTab === 'xomni') {
    if (activeTab.startsWith('place:')) {
    return <PlaceCardContent overridePlaceId={activeTab.slice('place:'.length) as ObservatoryView} />
  }

  return (
      <div data-testid="planet-card-xomni" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: 20 }}>
        <ScopeAgentChat
          scope="planet"
          id={planet}
          title={`${planetName} Intelligence Xomni`}
          hint={`Ask about everything on ${planetName}: identities, workspaces, growth, and project cards.`}
          suggestions={[`Summarize all identities on ${planetName}`, 'What is growing fastest?']}
        />
      </div>
    )
  }

  if (activeTab.startsWith('place:')) {
    return <PlaceCardContent overridePlaceId={activeTab.slice('place:'.length) as ObservatoryView} />
  }

  return (
    <section className="ws-content is-bare" style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
      {activeTab === 'growth' ? (
        <PlanetGrowthPage cards={userCards} />
      ) : activeTab === 'about' ? (
        <PlanetAboutPage planetId={planet} planetName={planetName} />
      ) : activeTab === 'identities' ? (
        <PlanetIdentitiesPage people={peopleOnPlanet} planetName={planetName} />
      ) : (
        <PlanetDashboardPage
          planetId={planet}
          planetName={planetName}
          identityCount={peopleOnPlanet.length}
          workspaceCount={companies.filter((c) => !c.id.startsWith('vp-mc-')).length}
          profileCount={profiles.length}
          cardCount={userCards.length}
        />
      )}
    </section>
  )
}
