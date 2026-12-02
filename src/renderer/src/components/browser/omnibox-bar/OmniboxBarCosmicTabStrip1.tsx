import React, { useRef } from 'react'
import { cardsOfCompany } from '../../../../../shared/company-scope'
import { profileKind } from '../../../../../shared/contracts/profiles'
import { cardLabel } from '../../../../../shared/card-label'
import { isProfileHomeCard, isProfileHomeId } from '../../../../../shared/profile-home'
import { cardInDomain, useDomainPick } from '../../../lib/domain-pick'
import { useAgentPages } from '../../../lib/agent-pages'
import { openProfileHomeForProfile } from '../../../lib/profile-home-open'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { CompanyButton, CosmosPath, PinNavButton } from '../nav-mode'
import { Dropdown, DropdownCardHeader, DropdownItem } from '../../dropdown'
import { BASE_CARD_LEVELS } from '../../../../../shared/card-levels'
import { cardInCountry, useCountryPick } from '../../../lib/country-pick'
import { useObserverUi } from '../../../lib/observer-ui'
import { homeTabTitle, useCosmos, useHomeView, useObservatory } from '../../../lib/cosmos'
import { GlobeIcon, MessageCircleIcon, PlusIcon, SparkIcon } from '../../common/ShellIcons'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { useSetupNav } from '../../welcome'
import { useInfoClass } from '../../../lib/cosmos-info'
import { useReached } from '../../../lib/nav-chain'
import { useNavPin } from '../../../lib/nav-pin'
import { useAutoNavSize } from '../../../lib/auto-nav-size'
import type { OmniboxBarCtx } from './useOmniboxBar'

export function OmniboxBarCosmicTabStrip1({ c }: { c: OmniboxBarCtx }): React.JSX.Element | null {
  const home = useHomeView(); const system = useObservatory((s) => s.view) === 'system'; const observatoryOpen = useCosmos((s) => s.observatoryOpen)
  const spacePicked = useReached('space'); const profilePicked = useReached('profile') // D10 / D11 only after their parent was picked
  const hubMode = false
  const { companies, onSelectCompany, activeCompany, activeProfile, profiles, tabs, activeTabId, cardTabs, activeMode, onSelectTab, onCloseTab, onNewTab, onSelectProfile, availableProjects, handleTabsWheel, tabsScrollRef } = c
  const groupRef = useRef<HTMLDivElement>(null)
  const [domains, navSize] = [useDomainPick(), useAutoNavSize(useNavPin((st) => st.size), groupRef)]; const countries = useCountryPick()
  /** While a new member is being set up only what they have created so far shows, and the tabs and + are hidden. */
  const setup = useSetupNav(companies, profiles)
  const infoClass = useInfoClass()
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const profileKindValue = activeProfile ? profileKind(activeProfile) : null
  const firstRealProfile = profiles.find((p) => profileKind(p) !== 'observer') ?? null
  const visibleCards = cardsOfCompany(activeCompany, companies, availableProjects).filter((p) => cardInDomain(domains, p.id) && cardInCountry(countries, p.id))
  const displayProfile = (activeProfile && profileKindValue !== 'observer' ? activeProfile : null) ?? firstRealProfile
  const profileCards = visibleCards.filter((p) => !isProfileHomeId(p.id) && !isProfileHomeCard(p) && (!displayProfile || p.profileId === displayProfile.id))
  const isProfileHomeActive = isProfileHomeId(c.activeProjectId)
  return (
    <>
        <div className="cosmic-tab-strip" role="tablist">
          {/* Top Navbar Selectors: 1. Profile Dropdown, 2. Respective Project Card Dropdown */}
          <div ref={groupRef} className={`cosmic-navbar-selectors-group is-nav-${navSize}${navSize === 'compact' ? ' is-compact' : ''}${infoClass}`}>
            <PinNavButton />
            <CosmosPath setup={setup} companies={companies} onSelectCompany={onSelectCompany} onCreateCompany={system ? undefined : c.onCreateCompany} />
            {(setup ? setup.hasCompany : !home && observatoryOpen && spacePicked) && (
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
                onOpenAddProfile={system ? undefined : c.onOpenAddProfile}
              />
            )}
            {(setup ? setup.hasProfile : !home && !hubMode && observatoryOpen && profilePicked) && (
            <Dropdown
              testId="profile-selector-btn"
              ariaLabel="Profile selector"
              title="Profile Home (L11) & Project Cards (L12)"
              infoLevel={10}
              icon="🙂"
              label={displayProfile ? (displayProfile.customName || displayProfile.displayName) : 'All Profiles'}
              active={Boolean(displayProfile)}
            >
              {(close) => (
                <>
                  {/* The profile's Profile Home card is the top button: it holds everything of the profile (life, money, journey, computer, its project cards). */}
                  <DropdownCardHeader
                    testId="profile-dropdown-profile-card" selected={isProfileHomeActive && !specialKind} level="L11" icon="🏠" accent={BASE_CARD_LEVELS.L11.accent}
                    name="Profile Home" type={displayProfile ? `${displayProfile.customName || displayProfile.displayName} · Profile Home card` : 'Profile Home card'}
                    onOpen={() => {
                      close()
                      void openProfileHomeForProfile(displayProfile ?? activeProfile ?? null)
                    }}
                  />
                  {profileCards.length > 0 ? (
                    <div className="cosmic-navbar-card-section" data-testid="profile-dropdown-project-cards">
                      <div className="cosmic-navbar-dropdown-header"><span className="cosmic-navbar-header-title">Project Cards (L12) ({profileCards.length})</span></div>
                      {profileCards.map((p) => (
                        <DropdownItem
                          key={p.id}
                          selected={c.activeProjectId === p.id && !specialKind}
                          onSelect={() => {
                            useSpecialCardUi.getState().closeSpecialCard()
                            useAgentPages.getState().close()
                            c.onSelectProject?.(p.id)
                            close()
                          }}
                        >
                          📁 {cardLabel(p) || 'Project'}
                        </DropdownItem>
                      ))}
                    </div>
                  ) : (
                    <div className="cosmic-navbar-dropdown-empty">No project cards yet.</div>
                  )}
                  {!system && (
                    <div className="cosmic-navbar-dropdown-footer">
                      <button
                        type="button"
                        className="cosmic-navbar-dropdown-item cosmic-navbar-add-card"
                        data-testid="profile-dropdown-add-card"
                        role="menuitem"
                        onClick={() => {
                          close()
                          useCreateCardUi.getState().open('freelance')
                        }}
                      >
                        <span>➕ Add card</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </Dropdown>
            )}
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
                      tabIndex={0}
                      aria-selected={isCtActive}
                      aria-label={ct.title}
                      className={`cosmic-tab is-card-tab ${isCtActive ? 'is-active' : ''}`}
                      onClick={ct.onClick}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          ct.onClick()
                        }
                      }}
                      data-tooltip={ct.title}
                    >
                      <span className="cosmic-tab-favicon" aria-hidden="true">{ct.icon}</span>
                      <span className="cosmic-tab-title">{ct.title}</span>
                      {isCtActive ? <span className="cosmic-tab-status-dot" data-status="ok" aria-hidden="true" /> : null}
                    </div>
                  )
                })}
    
                <div className="cosmic-tab-divider" aria-hidden />
              </>
            )}
    
            {/* Standard Browser Tabs */}
            {tabs.map((tab) => {
              const isActive = activeMode === 'browser' && tab.id === activeTabId
              const tabTitle = home && tab.id === 'tab_start' && !tab.url ? homeTabTitle() : tab.title || 'New Tab'
              return (
                <div
                  key={tab.id}
                  role="tab"
                  tabIndex={0}
                  aria-selected={isActive}
                  aria-label={tabTitle}
                  className={`cosmic-tab ${isActive ? 'is-active' : ''}`}
                  onClick={() => onSelectTab?.(tab.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectTab?.(tab.id)
                    }
                  }}
                  data-tooltip={tabTitle}
                >
                  <span className="cosmic-tab-favicon" aria-hidden="true">
                    {tab.url.includes('claude') ? <SparkIcon size={15} /> : tab.url.includes('whatsapp') ? <MessageCircleIcon size={15} /> : <GlobeIcon size={15} />}
                  </span>
                  <span className="cosmic-tab-title">{tabTitle}</span>
                  {tab.url && !tab.url.startsWith('cosmic://') ? (
                    <span className="cosmic-tab-status-dot" data-status="ok" aria-hidden="true" />
                  ) : null}
                  {tabs.length > 1 && (
                    <button
                      type="button"
                      className="cosmic-tab-close"
                      onClick={(e) => {
                        e.stopPropagation()
                        onCloseTab?.(tab.id)
                      }}
                      title="Close tab"
                      aria-label={`Close ${tabTitle}`}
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
              aria-label="Open new tab"
              data-tooltip="New tab"
            >
              <PlusIcon size={16} />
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
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                  <path d="M5 12h14" />
                </svg>
              </button>
              <button
                type="button"
                className="cosmic-win-btn cosmic-win-maximize"
                onClick={() => window.api?.windowControls?.maximize?.()}
                title="Maximize"
                aria-label="Maximize window"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
                  <rect x="5" y="5" width="14" height="14" rx="2" />
                </svg>
              </button>
              <button
                type="button"
                className="cosmic-win-btn cosmic-win-close"
                onClick={() => window.api?.windowControls?.close?.()}
                title="Close"
                aria-label="Close window"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </div>
        </div>
    </>
  )
}
