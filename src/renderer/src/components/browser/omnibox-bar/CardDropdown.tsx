import React from 'react'
import { groupCardsByType } from '../../../../../shared/company-tree'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import type { ProfileKind } from '../../../../../shared/contracts/profiles'
import { useAgentPages } from '../../../lib/agent-pages'
import { useProfileStore } from '../../../hooks/useProfiles'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { useObservatory } from '../../../lib/cosmos'
import { useOpenCard } from '../../../lib/open-card'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { profileHomeCardId } from '../../../../../shared/profile-home'
import type { OmniboxBarCtx } from './useOmniboxBar'
import { cardLabel } from '../../../../../shared/card-label'

export interface CardDropdownProps {
  c: OmniboxBarCtx
  visibleCards: DashboardProject[]
  /** An Observer or Global profile: the dropdown has one entry, the profile itself. */
  special: boolean
  specialKind: ProfileKind | null
  specialName: string
  domainFiltered: boolean
}

/** The project card dropdown. The cards scroll; the Add card button is always the last row and never scrolls away, even when there are no cards. */
export function CardDropdown({ c, visibleCards, special, specialKind, specialName, domainFiltered }: CardDropdownProps): React.JSX.Element {
  const system = useObservatory((s) => s.view) === 'system'
  const agentPage = useAgentPages((s) => s.page) // while a profile page is open, it (not a card) is what the selector shows as chosen
  const activeProfile = useProfileStore((s) => s.profiles.find((p) => p.id === s.activeProfileId))
  const profileName = activeProfile ? (activeProfile.customName || activeProfile.displayName) : 'Profile'
  const { activeProjectName, activeProjectId, onSelectProject, cardDropdownOpen, setCardDropdownOpen, setProfileDropdownOpen, cardDropdownRef, availableProjects } = c
  return (
    <div className="cosmic-navbar-selector-container" ref={cardDropdownRef}>
      <button
        type="button"
        className={`cosmic-navbar-selector-btn cosmic-card-selector-btn ${activeProjectName ? 'has-card' : ''}`}
        onClick={() => { setCardDropdownOpen((prev) => !prev); setProfileDropdownOpen(false) }}
        title={special ? `Current: ${specialName}` : activeProjectName ? `Active Card: ${activeProjectName}` : 'Select Project Card'}
        aria-label="Project card selector"
        aria-expanded={cardDropdownOpen}
      >
        <span className="cosmic-navbar-selector-icon">🎴</span>
        <span className="cosmic-navbar-selector-label">{special ? specialName : agentPage ? (agentPage.kind === 'info' ? 'Profile info' : 'Profile dashboard') : activeProjectName || 'Select Card'}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>

      {cardDropdownOpen && (
        <div className="cosmic-navbar-dropdown-menu" role="menu" style={system ? { minWidth: 460, maxHeight: 440 } : undefined}>
          {activeProfile ? (
            <button
              type="button"
              className="cosmic-navbar-dropdown-item"
              data-testid="card-dropdown-profile-card"
              role="menuitem"
              onClick={() => {
                useSpecialCardUi.getState().closeSpecialCard()
                setCardDropdownOpen(false)
                const homeId = profileHomeCardId(activeProfile.id)
                if (availableProjects.some((p) => p.id === homeId)) {
                  useAgentPages.getState().close()
                  useOpenCard.getState().open(homeId)
                } else {
                  useAgentPages.getState().open('dashboard', activeProfile.id)
                }
              }}
            >
              <span>🗂️ Profile Card: {profileName}</span>
            </button>
          ) : null}
          {!special ? (
            <div data-testid="profile-agent-buttons">
              <div className="cosmic-navbar-dropdown-header"><span className="cosmic-navbar-header-title">Profile</span></div>
              {(['info', 'dashboard'] as const).map((kind) => {
                const on = agentPage?.kind === kind
                return (
                  <button key={kind} type="button" className={`cosmic-navbar-dropdown-item ${on ? 'is-selected' : ''}`} role="menuitem" aria-current={on ? 'page' : undefined} data-testid={`profile-${kind}-btn`} onClick={() => { const id = useProfileStore.getState().activeProfileId; setCardDropdownOpen(false); if (id) useAgentPages.getState().open(kind, id) }}>
                    <span>{kind === 'info' ? 'Profile info' : 'Profile dashboard'}</span>
                    {on && <span className="cosmic-navbar-check">✓</span>}
                  </button>
                )
              })}
            </div>
          ) : null}
          {special ? (
            <button type="button" className="cosmic-navbar-dropdown-item is-selected" data-testid="card-profile-entry" role="menuitem" onClick={() => { setCardDropdownOpen(false); if (specialKind === 'observer') c.onObserver?.() }}>
              <span>{specialKind === 'observer' ? '🔭' : '👤'} {specialName}</span>
              <span className="cosmic-navbar-check">✓</span>
            </button>
          ) : visibleCards.length === 0 ? (
            <div className="cosmic-navbar-dropdown-empty">{domainFiltered ? 'No cards in this domain' : 'No project cards available'}</div>
          ) : (
            groupCardsByType(visibleCards).map((section) => (
              <div key={section.typeId} className="cosmic-navbar-card-section" data-testid={`card-section-${section.typeId}`}>
                <div className="cosmic-navbar-dropdown-header"><span className="cosmic-navbar-header-title">Cards · {section.label} ({section.items.length})</span></div>
                {section.items.map((p) => {
                  const isSelected = activeProjectId === p.id && !agentPage
                  return (
                    <button key={p.id} type="button" className={`cosmic-navbar-dropdown-item ${isSelected ? 'is-selected' : ''}`} onClick={() => { useAgentPages.getState().close(); onSelectProject?.(p.id); setCardDropdownOpen(false) }} role="menuitem">
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>📁</span>
                        <span style={{ fontWeight: 600 }}>{cardLabel(p) || 'Project'}</span>
                        {p.clientName && !p.system && <span style={{ fontSize: '11px', color: '#94a3b8' }}>[{p.clientName}]</span>}
                      </span>
                      {isSelected && <span className="cosmic-navbar-check">✓</span>}
                    </button>
                  )
                })}
              </div>
            ))
          )}
          {!system ? <div className="cosmic-navbar-dropdown-footer">
            <button type="button" className="cosmic-navbar-dropdown-item cosmic-navbar-add-card" data-testid="card-add-btn" role="menuitem" onClick={() => { setCardDropdownOpen(false); useCreateCardUi.getState().open('freelance') }}>
              <span>➕ Add card</span>
            </button>
          </div> : null}
        </div>
      )}
    </div>
  )
}
