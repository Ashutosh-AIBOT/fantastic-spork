import React, { useState } from 'react'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { PLACE_META, placeMetaOf } from './place-pages'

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

/** Collapsible sidebar rows for the 7 Observatory Place Cards. */
export function PlaceCardRows(): React.JSX.Element {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const placeId = useSpecialCardUi((s) => s.placeId)
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const openPlace = useSpecialCardUi((s) => s.openPlaceCard)
  const meta = placeMetaOf(placeId)
  const toggle = (g: string): void => setCollapsed((p) => ({ ...p, [g]: !p[g] }))

  return (
    <div data-testid="place-card-rows" style={{ display: 'grid', gap: 6, padding: '8px 10px' }}>
      <div style={{ display: 'grid', gap: 2 }}>
        <button type="button" onClick={() => toggle('Place')} aria-expanded={!collapsed['Place']} style={groupBtnStyle}>
          <span>{meta.name}</span>
          <span aria-hidden>{collapsed['Place'] ? '▸' : '▾'}</span>
        </button>
        {!collapsed['Place'] ? (
          <div style={{ display: 'grid', gap: 1 }}>
            {[
              { id: 'overview', icon: meta.icon, title: 'Overview & Identities' },
              { id: 'xomni', icon: '🤖', title: `${meta.name} Xomni` }
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                data-testid={`place-row-${r.id}`}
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

      <div style={{ display: 'grid', gap: 2 }}>
        <button type="button" onClick={() => toggle('Places')} aria-expanded={!collapsed['Places']} style={groupBtnStyle}>
          <span>All 7 Places</span>
          <span aria-hidden>{collapsed['Places'] ? '▸' : '▾'}</span>
        </button>
        {!collapsed['Places'] ? (
          <div style={{ display: 'grid', gap: 1 }}>
            {PLACE_META.map((p) => (
              <button
                key={p.id}
                type="button"
                data-testid={`place-switch-${p.id}`}
                className={`basic-project-tab-btn${placeId === p.id ? ' is-active' : ''}`}
                onClick={() => openPlace(p.id, 'overview')}
              >
                <span style={{ fontSize: 13 }} aria-hidden>{p.icon}</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
