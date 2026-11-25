import React, { useMemo, useState } from 'react'
import { profileKind } from '../../../../shared/contracts/profiles'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useProfileStore } from '../../hooks/useProfiles'
import { useActiveCompanyId } from '../../lib/active-company'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { selectProjectFromNavbar } from '../../layout/navbar-project'
import { WORKSPACE_BASE_ROWS } from './workspace-pages'

const EMPTY_ITEMS: never[] = []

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

/** Sidebar rows for the dedicated Workspace Card: Overview, Workspace Xomni, all Profiles in the workspace, and all Cards in the workspace. */
export function WorkspaceCardRows(): React.JSX.Element {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)

  const companyId = useActiveCompanyId((s) => s.id)
  const profiles = useProfileStore((s) => s.profiles)
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)

  const wsProfiles = useMemo(
    () => profiles.filter((p) => profileKind(p) !== 'observer' && (!companyId || p.companyId === companyId)),
    [profiles, companyId]
  )
  const profileIds = useMemo(() => new Set(wsProfiles.map((p) => p.id)), [wsProfiles])
  const wsCards = useMemo(
    () =>
      entries
        .map((e) => e.project)
        .filter(
          (p) =>
            p.workflowStatus !== 'completed' &&
            p.workflowStatus !== 'removed' &&
            p.cardType !== 'smart_ai' &&
            p.cardType !== 'domain_scraper' &&
            ((companyId && p.companyId === companyId) || profileIds.has(p.profileId))
        ),
    [entries, companyId, profileIds]
  )

  const toggle = (g: string): void => setCollapsed((prev) => ({ ...prev, [g]: !prev[g] }))
  const groups = ['Workspace', 'Smart AI']

  return (
    <div data-testid="workspace-card-rows" style={{ display: 'grid', gap: 6, padding: '8px 10px' }}>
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
                {WORKSPACE_BASE_ROWS.filter((r) => r.group === g).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    data-testid={`ws-row-${r.id}`}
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
        <button type="button" onClick={() => toggle('Profiles')} aria-expanded={!collapsed['Profiles']} style={groupBtnStyle}>
          <span>Profiles ({wsProfiles.length})</span>
          <span aria-hidden>{collapsed['Profiles'] ? '▸' : '▾'}</span>
        </button>
        {!collapsed['Profiles'] ? (
          <div style={{ display: 'grid', gap: 1 }}>
            {wsProfiles.map((pr) => {
              const key = `profile:${pr.id}`
              const count = wsCards.filter((c) => c.profileId === pr.id).length
              return (
                <button
                  key={pr.id}
                  type="button"
                  data-testid={`ws-profile-${pr.id}`}
                  className={`basic-project-tab-btn${activeTab === key ? ' is-active' : ''}`}
                  onClick={() => setTab(key)}
                >
                  <span style={{ fontSize: 12 }} aria-hidden>👤</span>
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pr.displayName}</span>
                  {count > 0 ? <span style={{ fontSize: 10, color: '#a78bfa', fontWeight: 700 }}>{count}</span> : null}
                </button>
              )
            })}
          </div>
        ) : null}
      </div>

      <div style={{ display: 'grid', gap: 2 }}>
        <button type="button" onClick={() => toggle('Cards')} aria-expanded={!collapsed['Cards']} style={groupBtnStyle}>
          <span>Project Cards ({wsCards.length})</span>
          <span aria-hidden>{collapsed['Cards'] ? '▸' : '▾'}</span>
        </button>
        {!collapsed['Cards'] ? (
          <div style={{ display: 'grid', gap: 1 }}>
            {wsCards.map((c) => (
              <button
                key={c.id}
                type="button"
                data-testid={`ws-card-${c.id}`}
                className="basic-project-tab-btn"
                onClick={() => { closeSpecial(); selectProjectFromNavbar(c.id, c.profileId) }}
              >
                <span style={{ fontSize: 12 }} aria-hidden>📁</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
