import React from 'react'
import { getMergedCelestials, useCelestialStore } from '../../lib/celestial-store'
import { useCosmos } from '../../lib/cosmos'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { buildSmartAiGroup, LevelCardSidebar, type SidebarGroup } from '../cards/LevelCardSidebar'
import { usePendingInScope, withCommonRows } from '../smart-ai'
import { PLACE_META } from '../place-card/place-pages'

/** Collapsible sidebar rows for the L6 Celestial Body Card: START, full SMART AI, and Places (7). */
export function PlanetCardRows(): React.JSX.Element {
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const pending = usePendingInScope()
  const { system, planet } = useCosmos((s) => s.path)
  const entities = useCelestialStore((s) => s.entities)
  const current = getMergedCelestials(system, entities).find((p) => p.id === planet)
  const planetName = current?.name ?? 'Celestial Body'

  const groups: SidebarGroup[] = [
    {
      id: 'start',
      title: 'Start',
      items: [
        {
          id: 'dashboard',
          icon: '🧭',
          label: 'Dashboard',
          active: !activeTab || activeTab === 'dashboard' || activeTab === 'overview',
          testId: 'planet-row-dashboard',
          onClick: () => setTab('dashboard')
        },
        {
          id: 'about',
          icon: '🪪',
          label: 'About',
          active: activeTab === 'about',
          testId: 'planet-row-about',
          onClick: () => setTab('about')
        },
        {
          id: 'growth',
          icon: '📈',
          label: 'Growth',
          active: activeTab === 'growth',
          testId: 'planet-row-growth',
          onClick: () => setTab('growth')
        }
      ]
    },
    buildSmartAiGroup(activeTab, setTab),
    {
      id: 'our-scope',
      title: `Our Scope · ${planetName} Places (${PLACE_META.length})`,
      items: [
        ...PLACE_META.map((p) => ({
          id: `place:${p.id}`,
          icon: p.icon,
          label: p.name,
          active: activeTab === `place:${p.id}`,
          testId: `planet-place-${p.id}`,
          onClick: () => setTab(`place:${p.id}`)
        })),
        {
          id: 'identities',
          icon: '👥',
          label: 'Identities',
          active: activeTab === 'identities',
          testId: 'planet-row-identities',
          onClick: () => setTab('identities')
        }
      ]
    }
  ]

  return <LevelCardSidebar testId="planet-card-rows" groups={withCommonRows(groups, activeTab, setTab, pending, 'planet')} />
}
