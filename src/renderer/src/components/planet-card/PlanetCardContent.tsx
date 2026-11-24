import React, { useMemo } from 'react'
import { planetsOf } from '../../../../shared/cosmos'
import { useProfileStore } from '../../hooks/useProfiles'
import { useActiveUserCards, useCompaniesList } from '../../lib/card-data'
import { useCosmos, type ObservatoryView } from '../../lib/cosmos'
import { usePeople } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { CardXomniView } from '../cards/CardShell'
import { PlaceCardContent } from '../place-card'
import { PlanetDashboardPage } from './PlanetDashboardPage'
import { PlanetAboutPage, PlanetGrowthPage, PlanetIdentitiesPage } from './PlanetInfoPages'

interface PlanetCardContentProps {
  overridePlanetId?: string
  overrideTab?: string
}

/** Main content router for the dedicated Planet Card. */
export function PlanetCardContent({ overridePlanetId, overrideTab }: PlanetCardContentProps = {}): React.JSX.Element {
  const storeTab = useSpecialCardUi((s) => s.activeTab)
  const activeTab = overrideTab ?? storeTab
  const { system, planet: storePlanet } = useCosmos((s) => s.path)
  const planet = overridePlanetId ?? storePlanet
  const planetName = planetsOf(system).find((p) => p.id === planet)?.name ?? 'Earth'
  const allPeople = usePeople((s) => s.people)
  const peopleOnPlanet = useMemo(() => allPeople.filter((p) => p.planetId === planet), [allPeople, planet])

  const { companies } = useCompaniesList()
  const profiles = useProfileStore((s) => s.profiles)
  const userCards = useActiveUserCards()

  if (activeTab === 'xomni') {
    return (
      <CardXomniView
        testId="planet-card-xomni"
        scope="planet"
        id={planet}
        title={`${planetName} Intelligence Xomni`}
        hint={`Ask about everything on ${planetName}: identities, workspaces, growth, and project cards.`}
        suggestions={[`Summarize all identities on ${planetName}`, 'What is growing fastest?']}
      />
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
