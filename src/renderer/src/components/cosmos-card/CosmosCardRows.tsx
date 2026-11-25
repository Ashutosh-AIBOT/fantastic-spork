import React, { useState } from 'react'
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
import { rowsForCosmosLevel } from './cosmos-pages'

const groupBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  width: '100%',
  background: 'rgba(255,255,255,0.03)',
  border: '1px solid rgba(255,255,255,0.06)',
  borderRadius: 6,
  color: '#94a3b8',
  letterSpacing: '.12em',
  textTransform: 'uppercase',
  padding: '5px 8px',
  fontSize: 10,
  fontWeight: 700,
  cursor: 'pointer',
  textAlign: 'left'
}

/** Collapsible sidebar rows for Void, Galaxy, Spiral Arm, and Star System Cards (L1–L5). */
export function CosmosCardRows(): React.JSX.Element {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const level = useSpecialCardUi((s) => s.cosmosLevel)
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const openCosmos = useSpecialCardUi((s) => s.openCosmosCard)
  const openPlanet = useSpecialCardUi((s) => s.openPlanetCard)
  const { path, pick } = useCosmos()
  const voidCurrent = useVoidUi((s) => s.current)
  const pickVoid = useVoidUi((s) => s.pick)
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

  const childTitle = level === 'void' ? 'Voids' : level === 'void_instance' ? 'Galaxies' : level === 'galaxy' ? 'Spiral Arms' : level === 'arm' ? 'Star Systems' : 'Celestial Bodies'
  const voidName = voids.find((v) => v.id === voidCurrent)?.name ?? 'Void 01'
  const galaxyName = galaxiesList.find((g) => g.id === path.galaxy)?.name ?? 'Galaxy'
  const armName = armsList.find((a) => a.id === path.arm)?.name ?? 'Spiral Arm'
  const systemName = systemsList.find((s) => s.id === path.system)?.name ?? 'Star System'
  const entityName = level === 'void_instance' ? voidName : level === 'galaxy' ? galaxyName : level === 'arm' ? armName : systemName
  const rows = rowsForCosmosLevel(level, entityName)
  const groups = [...new Set(rows.map((r) => r.group))]
  const toggle = (g: string): void => setCollapsed((p) => ({ ...p, [g]: !p[g] }))

  return (
    <div data-testid="cosmos-card-rows" style={{ display: 'grid', gap: 6, padding: '8px 10px' }}>
      {groups.map((g) => {
        const isOpen = !collapsed[g]
        return (
          <div key={g} style={{ display: 'grid', gap: 2 }}>
            <button type="button" onClick={() => toggle(g)} aria-expanded={isOpen} style={groupBtnStyle}>
              <span>{g}</span>
              <span aria-hidden>{isOpen ? '▾' : '▸'}</span>
            </button>
            {isOpen ? (
              <div style={{ display: 'grid', gap: 1 }}>
                {rows.filter((r) => r.group === g).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    data-testid={`cosmos-row-${r.id}`}
                    className={`basic-project-tab-btn${activeTab === r.id ? ' is-active' : ''}`}
                    onClick={() => setTab(r.id)}
                  >
                    <span style={{ fontSize: 13 }} aria-hidden>{r.icon}</span>
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )
      })}

      <div style={{ display: 'grid', gap: 2 }}>
        <button type="button" onClick={() => toggle('Children')} aria-expanded={!collapsed['Children']} style={groupBtnStyle}>
          <span>{childTitle} ({children.length})</span>
          <span aria-hidden>{collapsed['Children'] ? '▸' : '▾'}</span>
        </button>
        {!collapsed['Children'] ? (
          <div style={{ display: 'grid', gap: 1 }}>
            {children.map((c) => (
              <button
                key={c.id}
                type="button"
                data-testid={`cosmos-child-${c.id}`}
                className="basic-project-tab-btn"
                disabled={!c.ready}
                onClick={() => {
                  if (!c.ready) return
                  if (c.next === 'planet') {
                    pick('planet', c.id)
                    openPlanet('dashboard')
                  } else if (c.next === 'void_instance') {
                    pickVoid(c.id, true)
                    openCosmos('void_instance', 'overview')
                  } else {
                    pick(c.next, c.id)
                    openCosmos(c.next, 'overview')
                  }
                }}
              >
                <span style={{ fontSize: 13 }} aria-hidden>{c.icon}</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
