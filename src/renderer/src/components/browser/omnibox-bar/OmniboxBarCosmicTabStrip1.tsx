import React, { useRef } from 'react'
import { groupProfilesByKind } from '../../../../../shared/company-tree'
import { cardsOfCompany, profilesOfCompany } from '../../../../../shared/company-scope'
import { profileKind } from '../../../../../shared/contracts/profiles'
import { cardLabel } from '../../../../../shared/card-label'
import { cardInDomain, useDomainPick } from '../../../lib/domain-pick'
import { useAgentPages } from '../../../lib/agent-pages'
import { openProfileHomeCardOnly, resolveHomeSlug } from '../../../lib/profile-home-open'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { CompanyButton, CosmosPath, PinNavButton } from '../nav-mode'
import { cardInCountry, useCountryPick } from '../../../lib/country-pick'
import { useObserverUi } from '../../../lib/observer-ui'
import { homeTabTitle, useHomeView, useObservatory } from '../../../lib/cosmos'
import { CardDropdown } from './CardDropdown'
import { useSetupNav } from '../../welcome'
import { useInfoClass } from '../../../lib/cosmos-info'
import { useNavPin } from '../../../lib/nav-pin'
import { useAutoNavSize } from '../../../lib/auto-nav-size'
import type { OmniboxBarCtx } from './useOmniboxBar'

export function OmniboxBarCosmicTabStrip1({ c }: { c: OmniboxBarCtx }): React.JSX.Element | null {
  const home = useHomeView(); const system = useObservatory((s) => s.view) === 'system'
  const hubMode = false
  const { companies, onSelectCompany, activeCompany, activeProfile, profiles, tabs, activeTabId, cardTabs, activeMode, onSelectTab, onCloseTab, onNewTab, onSelectProfile, profileDropdownOpen, setProfileDropdownOpen, setCardDropdownOpen, profileDropdownRef, availableProjects, handleTabsWheel, tabsScrollRef } = c
  const groupRef = useRef<HTMLDivElement>(null)
  const [domains, navSize] = [useDomainPick(), useAutoNavSize(useNavPin((st) => st.size), groupRef)]; const countries = useCountryPick()
  /** While a new member is being set up only what they have created so far shows, and the tabs and + are hidden. */
  const setup = useSetupNav(companies, profiles)
  const infoClass = useInfoClass()
  const specialKind = activeProfile ? profileKind(activeProfile) : null
  /** An Observer or Global profile has one entry in the card dropdown: the profile itself. */
  const special = specialKind === 'observer' || specialKind === 'global'
  const specialName = activeProfile ? activeProfile.customName || activeProfile.displayName : ''
  const visibleCards = cardsOfCompany(activeCompany, companies, availableProjects).filter((p) => cardInDomain(domains, p.id) && cardInCountry(countries, p.id))
  const displayProfile = activeProfile && specialKind !== 'observer' ? activeProfile : null
  const profileCards = visibleCards.filter((p) => !displayProfile || p.profileId === displayProfile.id)
  return (
    <>
        <div className="cosmic-tab-strip" role="tablist">
          {/* Top Navbar Selectors: 1. Profile Dropdown, 2. Respective Project Card Dropdown */}
          <div ref={groupRef} className={`cosmic-navbar-selectors-group is-nav-${navSize}${navSize === 'compact' ? ' is-compact' : ''}${infoClass}`}>
            <PinNavButton />
            <CosmosPath setup={setup} />
            {(setup ? setup.hasCompany : !home) && (
              <CompanyButton
                companies={companies}
                activeCompany={activeCompany}
                onSelectCompany={onSelectCompany}
                onSelectProfile={(id) => {
                  const found = profiles.find((pr) => pr.id === id) ?? null
                  onSelectProfile(found)
                  useObserverUi.getState().hide()
                }}
                onCreateCompany={system ? undefined : c.onCreateCompany}
              />
            )}
            {(setup ? setup.hasProfile : !home && !hubMode) && (<>
            {/* 1. Profile Selector Dropdown */}
            <div className="cosmic-navbar-selector-container" data-info-level={7} ref={profileDropdownRef}>
              <button
                type="button"
                className={`cosmic-navbar-selector-btn cosmic-profile-selector-btn ${displayProfile ? 'is-active' : ''}`}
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
                  {displayProfile ? (displayProfile.customName || displayProfile.displayName) : 'All Profiles'}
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
                  {displayProfile && (
                    <button
                      type="button"
                      className="cosmic-navbar-dropdown-item"
                      data-testid="profile-dropdown-profile-card"
                      onClick={() => {
                        setProfileDropdownOpen(false)
                        void openProfileHomeCardOnly(resolveHomeSlug({ name: displayProfile.customName || displayProfile.displayName }))
                      }}
                      role="menuitem"
                    >
                      <span>🏠 Profile Home Card: {displayProfile.customName || displayProfile.displayName}</span>
                    </button>
                  )}
                  {profileCards.length > 0 && (
                    <div className="cosmic-navbar-card-section" data-testid="profile-dropdown-project-cards">
                      <div className="cosmic-navbar-dropdown-header"><span className="cosmic-navbar-header-title">Project Cards ({profileCards.length})</span></div>
                      {profileCards.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className={`cosmic-navbar-dropdown-item ${c.activeProjectId === p.id ? 'is-selected' : ''}`}
                          onClick={() => {
                            useSpecialCardUi.getState().closeSpecialCard()
                            useAgentPages.getState().close()
                            c.onSelectProject?.(p.id)
                            setProfileDropdownOpen(false)
                          }}
                          role="menuitem"
                        >
                          <span>📁 {cardLabel(p) || 'Project'}</span>
                          {c.activeProjectId === p.id && <span className="cosmic-navbar-check">✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    className={`cosmic-navbar-dropdown-item ${!displayProfile ? 'is-selected' : ''}`}
                    onClick={() => {
                      useSpecialCardUi.getState().closeSpecialCard()
                      onSelectProfile(null); useObserverUi.getState().hide() // All Profiles shows the cards, not the Observer page
                      setProfileDropdownOpen(false)
                    }}
                    role="menuitem"
                  >
                    <span>▦ All Profiles</span>
                    {!displayProfile && <span className="cosmic-navbar-check">✓</span>}
                  </button>
                  {groupProfilesByKind(profilesOfCompany(activeCompany, companies, profiles).filter((p) => p.id !== 'global-account-profile')).filter((sec) => sec.kind !== 'observer').map((sec) => (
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
                              useSpecialCardUi.getState().closeSpecialCard()
                              onSelectProfile(p); useObserverUi.getState().hide()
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
                  {c.onOpenAddProfile && !system ? (
                    <div className="cosmic-navbar-dropdown-footer">
                      <button type="button" className="cosmic-navbar-dropdown-item cosmic-navbar-add-card" data-testid="profile-add-btn" role="menuitem" onClick={() => { setProfileDropdownOpen(false); c.onOpenAddProfile?.() }}>
                        <span>➕ New Profile</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
    
            {!setup && <CardDropdown c={c} visibleCards={visibleCards} special={special} specialKind={specialKind} specialName={specialName} domainFiltered={domains.filter !== null} />}
            </>)}
          </div>
    
          {/* Scrollable Tabs Container with Chrome/Brave-style flex shrinking & wheel scroll */}
          <div className="cosmic-tabs-scroll-area" ref={tabsScrollRef} onWheel={handleTabsWheel} style={setup || infoClass ? { display: 'none' } : undefined}>
    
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
                  <span className="cosmic-tab-title">{home && tab.id === 'tab_start' && !tab.url ? homeTabTitle() : tab.title || 'New Tab'}</span>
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
