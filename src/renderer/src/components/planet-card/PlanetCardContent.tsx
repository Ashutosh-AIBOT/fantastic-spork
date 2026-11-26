import React, { useMemo } from 'react'
import { CardCommonPage, isCommonTab } from '../smart-ai'
import { useProfileStore } from '../../hooks/useProfiles'
import { useActiveUserCards, useCompaniesList } from '../../lib/card-data'
import { getMergedCelestials, useCelestialStore } from '../../lib/celestial-store'
import { useCosmos, type ObservatoryView } from '../../lib/cosmos'
import { usePeople } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { CardXomniView } from '../cards/CardShell'
import { LiveAgentTabView } from '../cards/LiveAgentTabView'
import { PlaceCardContent } from '../place-card'
import { PlanetDashboardPage } from './PlanetDashboardPage'
import { PlanetAboutPage, PlanetGrowthPage, PlanetIdentitiesPage } from './PlanetInfoPages'

interface PlanetCardContentProps {
  overridePlanetId?: string
  overrideTab?: string
}

/** Main content router for the dedicated L6 Celestial Body Card (Planets, Stars, Moons). */
export function PlanetCardContent({ overridePlanetId, overrideTab }: PlanetCardContentProps = {}): React.JSX.Element {
  const storeTab = useSpecialCardUi((s) => s.activeTab)
  const activeTab = overrideTab ?? storeTab
  const { system, planet: storePlanet } = useCosmos((s) => s.path)
  const planet = overridePlanetId ?? storePlanet
  const entities = useCelestialStore((s) => s.entities)
  const current = getMergedCelestials(system, entities).find((p) => p.id === planet)
  const planetName = current?.name ?? 'Celestial Body'
  const allPeople = usePeople((s) => s.people)
  const peopleOnPlanet = useMemo(() => allPeople.filter((p) => p.planetId === planet), [allPeople, planet])

  const { companies } = useCompaniesList()
  const profiles = useProfileStore((s) => s.profiles)
  const userCards = useActiveUserCards()

  if (isCommonTab(activeTab)) return <CardCommonPage tab={activeTab} />
  if (activeTab === 'hermes' || activeTab === 'paperclip' || activeTab === 'openclaw') {
    return <LiveAgentTabView agent={activeTab} cardId={`l6:${planet || 'earth'}`} entityName={planetName} />
  }

  if (activeTab === 'xomni') {
    return (
      <CardXomniView
        testId="planet-card-xomni"
        level="L6"
        id={`l6:${planet || 'earth'}`}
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
          kind={current?.kind}
          customFields={current?.customFields}
          identityCount={peopleOnPlanet.length}
          workspaceCount={companies.filter((c) => !c.id.startsWith('vp-mc-')).length}
          profileCount={profiles.length}
          cardCount={userCards.length}
        />
      )}
    </section>
  )
}
