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
import { usePendingInScope, withCommonRows } from '../smart-ai'

/** Collapsible sidebar rows for L1–L5 Cards: START (Dashboard, About), full SMART AI, and Children. */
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
        onClick: () => {
          if (level === 'void') { setTab(`void-page:${ch.id}`) }
          else if (level === 'void_instance') { pick('galaxy', ch.id); openCosmos('galaxy', 'overview') }
          else if (level === 'galaxy') { pick('arm', ch.id); openCosmos('arm', 'overview') }
          else if (level === 'arm') { pick('system', ch.id); openCosmos('system', 'overview') }
          else { pick('planet', ch.id); openPlanet('dashboard') }
        }
      }))
    }
  ]

  return <LevelCardSidebar testId="cosmos-card-rows" groups={withCommonRows(groups, activeTab, setTab, pending, 'cosmos')} />
}
