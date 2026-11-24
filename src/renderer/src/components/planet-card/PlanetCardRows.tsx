import React, { useState } from 'react'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { PLANET_ROWS } from './planet-pages'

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

/** Collapsible sidebar rows for the dedicated Planet Card. */
export function PlanetCardRows(): React.JSX.Element {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const groups = [...new Set(PLANET_ROWS.map((r) => r.group))]

  return (
    <div data-testid="planet-card-rows" style={{ display: 'grid', gap: 6, padding: '8px 10px' }}>
      {groups.map((g) => {
        const isOpen = !collapsed[g]
        return (
          <div key={g} style={{ display: 'grid', gap: 2 }}>
            <button type="button" onClick={() => setCollapsed((p) => ({ ...p, [g]: !p[g] }))} aria-expanded={isOpen} style={groupBtnStyle}>
              <span>{g}</span>
              <span aria-hidden>{isOpen ? '▾' : '▸'}</span>
            </button>
            {isOpen ? (
              <div style={{ display: 'grid', gap: 1 }}>
                {PLANET_ROWS.filter((r) => r.group === g).map((r) => (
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
    </div>
  )
}
