import React, { useMemo, useState } from 'react'
import { VOIDS_PEOPLE } from '../../../../voidsplan'
import { useCelestialStore } from '../../lib/celestial-store'
import { useCosmos } from '../../lib/cosmos'
import { usePeople } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { CreateCelestialModal } from '../browser/nav-mode'
import { buildSmartAiGroup, LevelCardSidebar, type SidebarGroup } from '../cards/LevelCardSidebar'
import { previewChild, usePendingInScope, withCommonRows } from '../smart-ai'
import { PLACE_META, placeMetaOf } from './place-pages'

/** Collapsible sidebar rows for L7 Observatory Place Cards: START, full SMART AI, Identities, and All Places (+ Create place). */
export function PlaceCardRows(): React.JSX.Element {
  const [creating, setCreating] = useState(false)
  const entities = useCelestialStore((s) => s.entities)
  const customPlaces = useMemo(() => entities.filter((e) => e.level === 'L7'), [entities])
  const placeId = useSpecialCardUi((s) => s.placeId)
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const pending = usePendingInScope()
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
        onClick: previewChild(setTab, {
          cardId: `L8:${idItem.id}`, level: 'L8', name: idItem.name, icon: '👤',
          open: () => { void usePeople.getState().setActive(idItem.id); openIdentityCard('overview') }
        })
      }))
    },
    {
      id: 'places',
      title: `Places (${PLACE_META.length + customPlaces.length})`,
      items: [
        ...PLACE_META.map((p) => ({
          id: p.id,
          icon: p.icon,
          label: p.name,
          active: placeId === p.id,
          testId: `place-switch-${p.id}`,
          onClick: () => openPlace(p.id, 'overview')
        })),
        ...customPlaces.map((cp) => ({
          id: cp.id,
          icon: cp.icon,
          label: cp.name,
          active: false,
          testId: `place-custom-${cp.id}`,
          onClick: () => openPlace('people', 'overview')
        })),
        {
          id: 'create-place',
          icon: '+',
          label: '+ Create place',
          testId: 'place-create-btn',
          onClick: () => setCreating(true)
        }
      ]
    }
  ]

  return (
    <>
      <LevelCardSidebar testId="place-card-rows" groups={withCommonRows(groups, activeTab, setTab, pending, 'place')} />
      {creating ? <CreateCelestialModal level="L7" parentId={planet} parentName="Earth" onCreated={() => setCreating(false)} onClose={() => setCreating(false)} /> : null}
    </>
  )
}
