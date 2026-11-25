import React, { useMemo } from 'react'
import { VOIDS_PEOPLE } from '../../../../voidsplan'
import { useCosmos } from '../../lib/cosmos'
import { usePeople } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { buildSmartAiGroup, LevelCardSidebar, type SidebarGroup } from '../cards/LevelCardSidebar'
import { PLACE_META, placeMetaOf } from './place-pages'

/** Collapsible sidebar rows for L7 Observatory Place Cards: START, full SMART AI, Identities, and All 7 Places. */
export function PlaceCardRows(): React.JSX.Element {
  const placeId = useSpecialCardUi((s) => s.placeId)
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const openPlace = useSpecialCardUi((s) => s.openPlaceCard)
  const openIdentityCard = useSpecialCardUi((s) => s.openIdentityCard)
  const planet = useCosmos((s) => s.path.planet)
  const allPeople = usePeople((s) => s.people)
  const meta = placeMetaOf(placeId)

  const identities = useMemo(() => {
    if (placeId === 'voidplans') return VOIDS_PEOPLE.map((vp) => ({ id: vp.id, name: vp.name }))
    if (placeId === 'people') return allPeople.filter((p) => p.planetId === planet).map((p) => ({ id: p.id, name: p.name }))
    return []
  }, [placeId, allPeople, planet])

  const groups: SidebarGroup[] = [
    {
      id: 'start',
      title: 'Start',
      items: [
        {
          id: 'overview',
          icon: '🧭',
          label: 'Dashboard',
          active: !activeTab || activeTab === 'overview' || activeTab === 'dashboard',
          testId: 'place-row-overview',
          onClick: () => setTab('overview')
        },
        {
          id: 'about',
          icon: '🪪',
          label: 'About',
          active: activeTab === 'about',
          testId: 'place-row-about',
          onClick: () => setTab('about')
        }
      ]
    },
    buildSmartAiGroup(activeTab, setTab),
    {
      id: 'our-scope',
      title: `Our Scope · ${meta.name} Identities (${identities.length})`,
      items: identities.map((idItem) => ({
        id: idItem.id,
        icon: '👤',
        label: idItem.name,
        testId: `place-identity-${idItem.id}`,
        onClick: () => {
          void usePeople.getState().setActive(idItem.id)
          openIdentityCard('overview')
        }
      }))
    },
    {
      id: 'places',
      title: 'All 7 Places',
      items: PLACE_META.map((p) => ({
        id: p.id,
        icon: p.icon,
        label: p.name,
        active: placeId === p.id,
        testId: `place-switch-${p.id}`,
        onClick: () => openPlace(p.id, 'overview')
      }))
    }
  ]

  return <LevelCardSidebar testId="place-card-rows" groups={groups} />
}
