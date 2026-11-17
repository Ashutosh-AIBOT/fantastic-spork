import React from 'react'
import { useNavMode } from '../../../lib/nav-mode'
import { CompanyPicker, NavModeButton } from '../nav-mode'
import type { OmniboxBarCtx } from './useOmniboxBar'

export function OmniboxBarCosmicTabStrip1({ c }: { c: OmniboxBarCtx }): React.JSX.Element | null {
  const home = useNavMode((s) => s.mode) === 'home'
  const { activeCompany, activeProfile, profiles, tabs, activeTabId, activeProjectName, activeProjectId, onSelectProject, cardTabs, cardSettingsTab, showAddWebsiteToCard, activeMode, onAddWebsiteToCard, onSelectTab, onCloseTab, onNewTab, onSelectProfile, handleTabsWheel, tabsScrollRef, companies, allProjects, onSelectCompany, onNewProject } = c
  return (
    <>
        <div className="cosmic-tab-strip" role="tablist">
          {/* First two buttons: Home / Company, then (Company only) the company, profile and card picker */}
          <div className="cosmic-navbar-selectors-group">
            <NavModeButton />
            {!home && (
              <CompanyPicker
                companies={companies}
                activeCompany={activeCompany}
                profiles={profiles}
                activeProfile={activeProfile}
                allProjects={allProjects}
                activeProjectId={activeProjectId ?? null}
                activeProjectName={activeProjectName ?? null}
                onSelectCompany={onSelectCompany}
                onSelectProfile={onSelectProfile}
                onSelectProject={(id) => onSelectProject?.(id)}
                onNewProject={onNewProject}
              />
            )}
          </div>

          {/* Scrollable Tabs Container with Chrome/Brave-style flex shrinking & wheel scroll */}
          <div className="cosmic-tabs-scroll-area" ref={tabsScrollRef} onWheel={handleTabsWheel}>
    
            {/* If an active project is selected, project its inner workspace sections as tabs */}
            {!home && cardTabs && cardTabs.length > 0 && (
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
    
            {/* Optional Add Website button (Default Hidden, shown only if explicitly enabled) */}
            {!home && showAddWebsiteToCard && onAddWebsiteToCard && (
              <button
                type="button"
                className="cosmic-tab-add-website"
                onClick={onAddWebsiteToCard}
                title="Attach website / web tool to this project card"
              >
                <span>+</span>
                <span>Add Website</span>
              </button>
            )}
    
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
            {/* Card Settings Tab (Locked at the very end, right before window controls) */}
            {!home && cardSettingsTab && (
              <div
                role="tab"
                aria-selected={activeMode === 'card' && Boolean(cardSettingsTab.isActive)}
                className={`cosmic-tab is-card-tab cosmic-tab-pinned-settings ${activeMode === 'card' && Boolean(cardSettingsTab.isActive) ? 'is-active' : ''}`}
                onClick={cardSettingsTab.onClick}
                title={cardSettingsTab.title}
              >
                <span className="cosmic-tab-favicon">{cardSettingsTab.icon}</span>
                <span className="cosmic-tab-title">{cardSettingsTab.title}</span>
              </div>
            )}
    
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
