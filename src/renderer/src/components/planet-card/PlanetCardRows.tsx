import React, { useMemo, useState } from 'react'
import { getMergedCelestials, useCelestialStore } from '../../lib/celestial-store'
import { useCosmos } from '../../lib/cosmos'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { CreateCelestialModal } from '../browser/nav-mode'
import { buildSmartAiGroup, LevelCardSidebar, type SidebarGroup } from '../cards/LevelCardSidebar'
import { previewChild, useCardBadges, withCommonRows } from '../smart-ai'
import { PLACE_META } from '../place-card/place-pages'

/** Collapsible sidebar rows for the L6 Celestial Body Card: START, full SMART AI, OUR SCOPE = its places (L7, built-in and created) + Create place. */
export function PlanetCardRows(): React.JSX.Element {
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const pending = useCardBadges()
  const { system, planet } = useCosmos((s) => s.path)
  const entities = useCelestialStore((s) => s.entities)
  const current = getMergedCelestials(system, entities).find((p) => p.id === planet)
  const planetName = current?.name ?? 'Celestial Body'
  const [creating, setCreating] = useState(false)
  const customPlaces = useMemo(() => entities.filter((e) => e.level === 'L7' && (!e.parentId || e.parentId === planet)), [entities, planet])
  const openPlace = useSpecialCardUi((s) => s.openPlaceCard)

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
      title: `Our Scope · ${planetName} Places (${PLACE_META.length + customPlaces.length})`,
      items: [
        ...PLACE_META.map((p) => ({
          id: `place:${p.id}`,
          icon: p.icon,
          label: p.name,
          active: activeTab === `place:${p.id}`,
          testId: `planet-place-${p.id}`,
          onClick: () => setTab(`place:${p.id}`)
        })),
        // Places created on this body are its children too (moved here from the Place card, where they were siblings).
        ...customPlaces.map((cp) => ({
          id: `custom:${cp.id}`,
          icon: cp.icon,
          label: cp.name,
          testId: `planet-custom-place-${cp.id}`,
          onClick: previewChild(setTab, { cardId: `L7:${cp.id}`, level: 'L7', name: cp.name, icon: cp.icon, open: () => openPlace('people', 'overview') })
        })),
        { id: 'create-place', icon: '+', label: '+ Create place', testId: 'planet-create-place', onClick: () => setCreating(true) }
      ]
    }
  ]

  return (
    <>
      <LevelCardSidebar testId="planet-card-rows" groups={withCommonRows(groups, activeTab, setTab, pending, 'planet')} />
      {creating ? <CreateCelestialModal level="L7" parentId={planet} parentName={planetName} onCreated={() => setCreating(false)} onClose={() => setCreating(false)} /> : null}
    </>
  )
}
