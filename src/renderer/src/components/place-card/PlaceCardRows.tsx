import React, { useMemo } from 'react'
import { VOIDS_PEOPLE } from '../../../../voidsplan'
import { useCosmos } from '../../lib/cosmos'
import { usePeople } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { buildSmartAiGroup, LevelCardSidebar, type SidebarGroup } from '../cards/LevelCardSidebar'
import { previewChild, useCardBadges, withCommonRows } from '../smart-ai'
import { placeMetaOf } from './place-pages'

/** Collapsible sidebar rows for L7 Observatory Place Cards: START, full SMART AI, OUR SCOPE = its identities (L8). Never the other places (siblings): those live in the L6 card. */
export function PlaceCardRows(): React.JSX.Element {
  const placeId = useSpecialCardUi((s) => s.placeId)
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const pending = useCardBadges()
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
    }
  ]

  return <LevelCardSidebar testId="place-card-rows" groups={withCommonRows(groups, activeTab, setTab, pending, 'place')} />
}
