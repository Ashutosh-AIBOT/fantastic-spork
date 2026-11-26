import React from 'react'
import {
  getMergedArms,
  getMergedCelestials,
  getMergedGalaxies,
  getMergedSystems,
  getMergedVoids,
  useCelestialStore
} from '../../lib/celestial-store'
import { useCosmos } from '../../lib/cosmos'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { useVoidUi } from '../../lib/void-ui'
import { buildSmartAiGroup, LevelCardSidebar, type SidebarGroup } from '../cards/LevelCardSidebar'
import { previewChild, usePendingInScope, withCommonRows } from '../smart-ai'

/** Collapsible sidebar rows for L1–L5 Cards: START (Dashboard, About), full SMART AI, and Children. */
const CHILD_LEVEL = { void: 'L2', void_instance: 'L3', galaxy: 'L4', arm: 'L5', system: 'L6' } as const
/** The child's own activity id (same rule as card-context: anything under a Void other than Void 01 carries its Void). */
const childCardId = (level: keyof typeof CHILD_LEVEL, id: string, voidId: string): string => `${CHILD_LEVEL[level]}:${voidId && voidId !== 'v1' ? `${voidId}/` : ''}${id}`

export function CosmosCardRows(): React.JSX.Element {
  const level = useSpecialCardUi((s) => s.cosmosLevel)
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const pending = usePendingInScope()
  const openCosmos = useSpecialCardUi((s) => s.openCosmosCard)
  const openPlanet = useSpecialCardUi((s) => s.openPlanetCard)
  const { path, pick } = useCosmos()
  const voidCurrent = useVoidUi((s) => s.current)
  const entities = useCelestialStore((s) => s.entities)

  const voids = getMergedVoids(entities)
  const galaxiesList = getMergedGalaxies(voidCurrent, entities)
  const armsList = getMergedArms(path.galaxy, entities)
  const systemsList = getMergedSystems(path.arm, entities)
  const celestialsList = getMergedCelestials(path.system, entities)

  const children =
    level === 'void'
      ? voids.map((v) => ({ id: v.id, name: v.name, icon: '◉', next: 'void_instance' as const, ready: v.ready }))
      : level === 'void_instance'
        ? galaxiesList.map((g) => ({ id: g.id, name: g.name, icon: g.icon ?? '🌌', next: 'galaxy' as const, ready: true }))
        : level === 'galaxy'
          ? armsList.map((a) => ({ id: a.id, name: a.name, icon: a.icon ?? '🌀', next: 'arm' as const, ready: true }))
          : level === 'arm'
            ? systemsList.map((s) => ({ id: s.id, name: s.name, icon: s.icon ?? '⭐', next: 'system' as const, ready: true }))
            : celestialsList.map((p) => ({ id: p.id, name: p.name, icon: p.icon ?? '🪐', next: 'planet' as const, ready: true }))

  const childTitle =
    level === 'void'
      ? 'Scope Area'
      : level === 'void_instance'
        ? 'Galaxies'
        : level === 'galaxy'
          ? 'Spiral Arms'
          : level === 'arm'
            ? 'Star Systems'
            : 'Celestial Bodies'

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
          testId: 'cosmos-row-overview',
          onClick: () => setTab('overview')
        },
        {
          id: 'about',
          icon: '🪪',
          label: 'About',
          active: activeTab === 'about' || activeTab === 'details' || activeTab === 'health',
          testId: 'cosmos-row-about',
          onClick: () => setTab('about')
        }
      ]
    },
    buildSmartAiGroup(activeTab, setTab),
    {
      id: 'our-scope',
      title: `Our Scope · ${level === 'void' ? 'Voids' : childTitle} (${children.length})`,
      items: children.map((ch) => ({
        id: ch.id,
        icon: ch.icon,
        label: ch.name,
        badge: ch.ready === false ? 'Soon' : undefined,
        active: level === 'void' && activeTab === `void-page:${ch.id}`,
        testId: `cosmos-child-${ch.id}`,
        // P13: a child opens inside this card; only its "Open this card" button moves the top bar.
        onClick: level === 'void' ? () => setTab(`void-page:${ch.id}`) : previewChild(setTab, {
          cardId: childCardId(level, ch.id, voidCurrent), level: CHILD_LEVEL[level], name: ch.name, icon: ch.icon,
          open: () => {
            if (level === 'void_instance') { pick('galaxy', ch.id); openCosmos('galaxy', 'overview') }
            else if (level === 'galaxy') { pick('arm', ch.id); openCosmos('arm', 'overview') }
            else if (level === 'arm') { pick('system', ch.id); openCosmos('system', 'overview') }
            else { pick('planet', ch.id); openPlanet('dashboard') }
          }
        })
      }))
    }
  ]

  return <LevelCardSidebar testId="cosmos-card-rows" groups={withCommonRows(groups, activeTab, setTab, pending, 'cosmos')} />
}
