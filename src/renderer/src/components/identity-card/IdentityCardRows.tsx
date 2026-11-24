import React, { useEffect, useMemo, useState } from 'react'
import type { Company } from '../../../../shared/company-contract'
import { useActiveCompanyId } from '../../lib/active-company'
import { openProfileHome } from '../../lib/profile-home-open'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { switchTo } from '../../lib/switch'
import { IDENTITY_BASE_ROWS } from './identity-pages'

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

/** Sidebar rows for the dedicated Planet-User-Identity Card: Identity Overview, Profile Home, all Working Spaces, Companies, and Observer Xomni. */
export function IdentityCardRows(): React.JSX.Element {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const openWorkspaceCard = useSpecialCardUi((s) => s.openWorkspaceCard)
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)

  const [companies, setCompanies] = useState<Company[]>([])
  useEffect(() => {
    void window.api?.company?.list?.().then((res) => {
      if (Array.isArray(res)) setCompanies(res)
    }).catch(() => undefined)
  }, [])
  const workspaces = useMemo(() => companies.filter((c) => !c.id.startsWith('vp-mc-')), [companies])
  const toggle = (g: string): void => setCollapsed((prev) => ({ ...prev, [g]: !prev[g] }))
  const groups = ['Identity', 'Working Spaces', 'Companies', 'Smart AI']

  const handleRowClick = (id: string): void => {
    if (id === 'home') {
      closeSpecial()
      void openProfileHome()
      return
    }
    if (id === 'companies') {
      closeSpecial()
      void switchTo({ mode: 'companies' })
      return
    }
    setTab(id)
  }

  return (
    <div data-testid="identity-card-rows" style={{ display: 'grid', gap: 6, padding: '8px 10px' }}>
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
                {IDENTITY_BASE_ROWS.filter((r) => r.group === g).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    data-testid={`identity-row-${r.id}`}
                    className={`basic-project-tab-btn${activeTab === r.id ? ' is-active' : ''}`}
                    onClick={() => handleRowClick(r.id)}
                  >
                    <span style={{ fontSize: 13 }} aria-hidden>{r.icon}</span>
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
                  </button>
                ))}
                {g === 'Working Spaces'
                  ? workspaces.map((ws) => (
                      <button
                        key={ws.id}
                        type="button"
                        data-testid={`identity-ws-${ws.id}`}
                        className="basic-project-tab-btn"
                        onClick={() => {
                          useActiveCompanyId.setState({ id: ws.id })
                          void switchTo({ mode: 'company' })
                          openWorkspaceCard('overview')
                        }}
                      >
                        <span style={{ fontSize: 12 }} aria-hidden>🗂️</span>
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>
                          {ws.name}
                        </span>
                      </button>
                    ))
                  : null}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
