import React, { useState } from 'react'
import { getMergedCelestials, useCelestialStore } from '../../lib/celestial-store'
import { useCosmos } from '../../lib/cosmos'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { PLACE_META } from '../place-card/place-pages'
import { rowsForCelestial } from './planet-pages'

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

/** Collapsible sidebar rows for the dedicated L6 Celestial Body Card, including all 7 Places. */
export function PlanetCardRows(): React.JSX.Element {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const { system, planet } = useCosmos((s) => s.path)
  const entities = useCelestialStore((s) => s.entities)
  const current = getMergedCelestials(system, entities).find((p) => p.id === planet)
  const planetName = current?.name ?? 'Celestial Body'
  const rows = rowsForCelestial(planetName, current?.kind ?? 'planet')
  const groups = [...new Set(rows.map((r) => r.group))]
  const toggle = (g: string): void => setCollapsed((p) => ({ ...p, [g]: !p[g] }))

  return (
    <div data-testid="planet-card-rows" style={{ display: 'grid', gap: 6, padding: '8px 10px' }}>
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
                    data-testid={`planet-row-${r.id}`}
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
        <button type="button" onClick={() => toggle('Places')} aria-expanded={!collapsed['Places']} style={groupBtnStyle}>
          <span>{planetName} Places ({PLACE_META.length})</span>
          <span aria-hidden>{collapsed['Places'] ? '▸' : '▾'}</span>
        </button>
        {!collapsed['Places'] ? (
          <div style={{ display: 'grid', gap: 1 }}>
            {PLACE_META.map((p) => {
              const key = `place:${p.id}`
              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`planet-place-${p.id}`}
                  className={`basic-project-tab-btn${activeTab === key ? ' is-active' : ''}`}
                  onClick={() => setTab(key)}
                >
                  <span style={{ fontSize: 13 }} aria-hidden>{p.icon}</span>
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                </button>
              )
            })}
          </div>
        ) : null}
      </div>
    </div>
  )
}
