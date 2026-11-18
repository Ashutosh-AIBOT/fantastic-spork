import React from 'react'
import { groupCardsByType, groupProfilesByKind } from '../../../../../shared/company-tree'
import { cardsOfCompany, profilesOfCompany } from '../../../../../shared/company-scope'
import { profileKind } from '../../../../../shared/contracts/profiles'
import { cardInDomain, useDomainPick } from '../../../lib/domain-pick'
import { useNavMode } from '../../../lib/nav-mode'
import { useCardsMode } from '../../../lib/cards-mode'
import { CardsModeButton, CompanyButton, DomainsButton, NavModeButton, PinNavButton } from '../nav-mode'
import { useNavPin } from '../../../lib/nav-pin'
import type { OmniboxBarCtx } from './useOmniboxBar'

export function OmniboxBarCosmicTabStrip1({ c }: { c: OmniboxBarCtx }): React.JSX.Element | null {
  const home = useNavMode((s) => s.mode) === 'home'
  const hubMode = useCardsMode((s) => s.mode) === 'hub'
  const { companies, onSelectCompany, activeCompany, activeProfile, profiles, tabs, activeTabId, activeProjectName, activeProjectId, onSelectProject, cardTabs, activeMode, onSelectTab, onCloseTab, onNewTab, onSelectProfile, profileDropdownOpen, setProfileDropdownOpen, cardDropdownOpen, setCardDropdownOpen, profileDropdownRef, cardDropdownRef, availableProjects, handleTabsWheel, tabsScrollRef } = c
  const domains = useDomainPick()
  const pinned = useNavPin((st) => st.pinned)
  const specialKind = activeProfile ? profileKind(activeProfile) : null
  /** An Observer or Global profile has one entry in the card dropdown: the profile itself. */
  const special = specialKind === 'observer' || specialKind === 'global'
  const specialName = activeProfile ? activeProfile.customName || activeProfile.displayName : ''
  const visibleCards = cardsOfCompany(activeCompany, companies, availableProjects).filter((p) => cardInDomain(domains, p.id))
  return (
    <>
        <div className="cosmic-tab-strip" role="tablist">
          {/* Top Navbar Selectors: 1. Profile Dropdown, 2. Respective Project Card Dropdown */}
          <div className={`cosmic-navbar-selectors-group${pinned ? '' : ' is-compact'}`}>
            <PinNavButton />
            <NavModeButton />
            {!home && (
              <CompanyButton companies={companies} activeCompany={activeCompany} onSelectCompany={onSelectCompany} />
            )}
            {!home && <CardsModeButton />}
            {!home && !hubMode && (<>
            {/* 1. Profile Selector Dropdown */}
            <div className="cosmic-navbar-selector-container" ref={profileDropdownRef}>
              <button
                type="button"
                className={`cosmic-navbar-selector-btn cosmic-profile-selector-btn ${activeProfile ? 'is-active' : ''}`}
                onClick={() => {
                  setProfileDropdownOpen((prev) => !prev)
                  setCardDropdownOpen(false)
                }}
                title="Filter by Profile"
                aria-label="Profile selector"
                aria-expanded={profileDropdownOpen}
              >
                <span className="cosmic-navbar-selector-icon">🙂</span>
                <span className="cosmic-navbar-selector-label">
                  {activeProfile ? (activeProfile.customName || activeProfile.displayName) : 'All Profiles'}
                </span>
                <span className="cosmic-navbar-selector-arrow">▾</span>
              </button>
              {profileDropdownOpen && (
                <div className="cosmic-navbar-dropdown-menu" role="menu">
                  {activeCompany && (
                    <div className="cosmic-navbar-dropdown-header">
                      <span className="cosmic-navbar-company-badge">🏢 {activeCompany.name}</span>
                    </div>
                  )}
                  <button
                    type="button"
                    className={`cosmic-navbar-dropdown-item ${!activeProfile ? 'is-selected' : ''}`}
                    onClick={() => {
                      onSelectProfile(null)
                      setProfileDropdownOpen(false)
                    }}
                    role="menuitem"
                  >
                    <span>▦ All Profiles</span>
                    {!activeProfile && <span className="cosmic-navbar-check">✓</span>}
                  </button>
                  {groupProfilesByKind(profilesOfCompany(activeCompany, companies, profiles).filter((p) => p.id !== 'global-account-profile')).map((sec) => (
                    <div key={sec.kind} data-testid={`profile-section-${sec.kind}`}>
                      <div className="cosmic-navbar-section-header">{sec.label} ({sec.items.length})</div>
                      {sec.items.length === 0 ? <div className="cosmic-navbar-section-empty">None yet</div> : null}
                      {sec.items.map((p) => {
                        const label = p.customName || p.displayName
                        const isSelected = activeProfile?.id === p.id
                        return (
                          <button
                            key={`${sec.kind}-${p.id}`}
                            type="button"
                            className={`cosmic-navbar-dropdown-item ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => {
                              onSelectProfile(p)
                              setProfileDropdownOpen(false)
                            }}
                            role="menuitem"
                          >
                            <span>👤 {label}</span>
                            {isSelected && <span className="cosmic-navbar-check">✓</span>}
                          </button>
                        )
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
    
            {/* Domains: one of the 101 knowledge domains for the current card */}
            <DomainsButton locked={special} />

            {/* 2. Project Card Selector Dropdown */}
            <div className="cosmic-navbar-selector-container" ref={cardDropdownRef}>
              <button
                type="button"
                className={`cosmic-navbar-selector-btn cosmic-card-selector-btn ${activeProjectName ? 'has-card' : ''}`}
                onClick={() => {
                  setCardDropdownOpen((prev) => !prev)
                  setProfileDropdownOpen(false)
                }}
                title={special ? `Current: ${specialName}` : activeProjectName ? `Active Card: ${activeProjectName}` : 'Select Project Card'}
                aria-label="Project card selector"
                aria-expanded={cardDropdownOpen}
              >
                <span className="cosmic-navbar-selector-icon">🎴</span>
                <span className="cosmic-navbar-selector-label">
                  {special ? specialName : activeProjectName || 'Select Card'}
                </span>
                <span className="cosmic-navbar-selector-arrow">▾</span>
              </button>
    
              {cardDropdownOpen && (
                <div className="cosmic-navbar-dropdown-menu" role="menu">
                  {special ? (
                    <button
                      type="button"
                      className="cosmic-navbar-dropdown-item is-selected"
                      data-testid="card-profile-entry"
                      role="menuitem"
                      onClick={() => { setCardDropdownOpen(false); if (specialKind === 'observer') c.onObserver?.() }}
                    >
                      <span>{specialKind === 'observer' ? '🔭' : '👤'} {specialName}</span>
                      <span className="cosmic-navbar-check">✓</span>
                    </button>
                  ) : visibleCards.length === 0 ? (
                    <div className="cosmic-navbar-dropdown-empty">
                      {domains.filter !== null ? 'No cards in this domain' : 'No project cards available'}
                    </div>
                  ) : (
                    groupCardsByType(visibleCards).map((section) => (
                      <div key={section.typeId} className="cosmic-navbar-card-section" data-testid={`card-section-${section.typeId}`}>
                        <div className="cosmic-navbar-dropdown-header">
                          <span className="cosmic-navbar-header-title">{section.label} ({section.items.length})</span>
                        </div>
                        {section.items.map((p) => {
                      const isSelected = activeProjectId === p.id
                      const name = p.name || p.teamName || 'Project'
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className={`cosmic-navbar-dropdown-item ${isSelected ? 'is-selected' : ''}`}
                          onClick={() => {
                            onSelectProject?.(p.id)
                            setCardDropdownOpen(false)
                          }}
                          role="menuitem"
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>📁</span>
                            <span style={{ fontWeight: 600 }}>{name}</span>
                            {p.clientName && (
                              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                                [{p.clientName}]
                              </span>
                            )}
                          </span>
                          {isSelected && <span className="cosmic-navbar-check">✓</span>}
                        </button>
                      )
                        })}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
            </>)}
          </div>
    
          {/* Scrollable Tabs Container with Chrome/Brave-style flex shrinking & wheel scroll */}
          <div className="cosmic-tabs-scroll-area" ref={tabsScrollRef} onWheel={handleTabsWheel}>
    
            {/* If an active project is selected, project its inner workspace sections as tabs */}
            {!home && !hubMode && cardTabs && cardTabs.length > 0 && (
              <>
                {cardTabs.map((ct) => {
                  const isCtActive = activeMode === 'card' && Boolean(ct.isActive)
                  return (
                    <div
                      key={ct.id}
                      role="tab"
                      aria-selected={isCtActive}
                      className={`cosmic-tab is-card-tab ${isCtActive ? 'is-active' : ''}`}
                      onClick={ct.onClick}
                      title={ct.title}
                    >
                      <span className="cosmic-tab-favicon">{ct.icon}</span>
                      <span className="cosmic-tab-title">{ct.title}</span>
                    </div>
                  )
                })}
    
                <div className="cosmic-tab-divider" aria-hidden />
              </>
            )}
    
            {/* Standard Browser Tabs */}
            {tabs.map((tab) => {
              const isActive = activeMode === 'browser' && tab.id === activeTabId
              return (
                <div
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  className={`cosmic-tab ${isActive ? 'is-active' : ''}`}
                  onClick={() => onSelectTab?.(tab.id)}
                >
                  <span className="cosmic-tab-favicon">
                    {tab.url.includes('claude') ? '🤖' : tab.url.includes('whatsapp') ? '🟢' : '🌐'}
                  </span>
                  <span className="cosmic-tab-title">{home && tab.id === 'tab_start' && !tab.url ? 'Home' : tab.title || 'New Tab'}</span>
                  {tabs.length > 1 && (
                    <button
                      type="button"
                      className="cosmic-tab-close"
                      onClick={(e) => {
                        e.stopPropagation()
                        onCloseTab?.(tab.id)
                      }}
                      title="Close tab"
                    >
                      ×
                    </button>
                  )}
                </div>
              )
            })}
    
            {/* New Tab Button */}
            <button
              type="button"
              className="cosmic-tab-new"
              onClick={onNewTab}
              title="New tab"
              aria-label="Open new tab"
            >
              +
            </button>
          </div>
    
          {/* Draggable spacer pushing window controls and pinned settings to the right */}
          <div className="cosmic-tab-strip-spacer" aria-hidden />
    
          {/* Permanently Locked Right Controls Container: Card Settings Tab + Window Controls */}
          <div className="cosmic-tabs-locked-controls">
            {/* Chrome-Style Window Controls (Minimize, Maximize, Close) */}
            <div className="cosmic-window-controls" role="group" aria-label="Window controls">
              <button
                type="button"
                className="cosmic-win-btn cosmic-win-minimize"
                onClick={() => window.api?.windowControls?.minimize?.()}
                title="Minimize"
                aria-label="Minimize window"
              >
                <svg width="10" height="1" viewBox="0 0 10 1">
                  <rect width="10" height="1" fill="currentColor" />
                </svg>
              </button>
              <button
                type="button"
                className="cosmic-win-btn cosmic-win-maximize"
                onClick={() => window.api?.windowControls?.maximize?.()}
                title="Maximize"
                aria-label="Maximize window"
              >
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor">
                  <rect x="0.5" y="0.5" width="9" height="9" strokeWidth="1" />
                </svg>
              </button>
              <button
                type="button"
                className="cosmic-win-btn cosmic-win-close"
                onClick={() => window.api?.windowControls?.close?.()}
                title="Close"
                aria-label="Close window"
              >
                <svg width="10" height="10" viewBox="0 0 10 10">
                  <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>
        </div>
    </>
  )
}
