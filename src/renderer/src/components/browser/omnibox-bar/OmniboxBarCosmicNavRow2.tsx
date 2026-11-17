import React from 'react'
import { ScopeAvatarMenu } from '../ScopeAvatarMenu'
import { ChromiumColonMenu } from '../ChromiumColonMenu'
import { useNavMode } from '../../../lib/nav-mode'
import type { OmniboxBarCtx } from './useOmniboxBar'

export function OmniboxBarCosmicNavRow2({ c }: { c: OmniboxBarCtx }): React.JSX.Element | null {
  const home = useNavMode((s) => s.mode) === 'home'
  const { activeCompany, companies, activeProfile, profiles, allProjects, onSelectProject, onNewTab, onNavigate, onGoBack, onGoForward, onReload, onSelectCompany, onCreateCompany, onSelectProfile, onToggleRightSidebar, _onToggleFullScreen, onOpenObservability, onOpenAddProfile, onOpenSettings, sidebarButtons, onAddPlatform, onNewProject, onObserver, onOpenProfilesHub, showProjectCards, onRenameProject, inputValue, setInputValue, handleKeyDown } = c
  return (
    <>
        <div className="cosmic-nav-row">
          {/* Navigation Buttons */}
          <div className="cosmic-nav-controls">
            <button
              type="button"
              onClick={onGoBack}
              className="cosmic-nav-btn"
              title="Click to go back"
              aria-label="Back"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onGoForward}
              className="cosmic-nav-btn"
              title="Click to go forward"
              aria-label="Forward"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onReload}
              className="cosmic-nav-btn"
              title="Reload this page"
              aria-label="Reload"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>
          </div>
    
          {/* Smart Omnibox URL / Google Search Bar */}
          <div className="cosmic-omnibox-wrapper">
            <svg
              className="cosmic-omnibox-icon"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search Google or enter URL (e.g. claude.ai)..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              className="cosmic-omnibox-input"
              aria-label="Address and search bar"
            />
            {inputValue && (
              <button
                type="button"
                onClick={() => {
                  setInputValue('')
                  onNavigate('')
                }}
                className="cosmic-omnibox-clear"
                title="Clear input"
              >
                Clear
              </button>
            )}
          </div>
    
          {/* Right Actions: Observability + API Drawer + Circular Profile Avatar Menu */}
          <div className="cosmic-nav-actions">
            {!home && (<>
            <button
              type="button"
              onClick={onOpenObservability}
              className="cosmic-nav-btn"
              title="Company Scrape Observability"
              aria-label="Observability"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </button>
    
            <button
              type="button"
              onClick={onToggleRightSidebar}
              className="cosmic-nav-btn"
              title="Toggle API & Network Drawer"
              aria-label="Network API Monitor"
              style={{ color: '#A78BFA' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </button>
    
            {/* Chrome-Style Circular Profile Avatar Menu (Images 2 & 4 Parity) */}
            <ScopeAvatarMenu
              activeCompany={activeCompany}
              companies={companies}
              activeProfile={activeProfile}
              profiles={profiles}
              allProjects={allProjects}
              onSelectProject={onSelectProject}
              onSelectCompany={onSelectCompany}
              onCreateCompany={onCreateCompany}
              onSelectProfile={onSelectProfile}
              onOpenObservability={onOpenObservability}
              onOpenAddProfile={onOpenAddProfile}
              onOpenSettings={onOpenSettings}
              onAddPlatform={onAddPlatform}
              onNewProject={onNewProject}
              onObserver={onObserver}
              showProjectCards={showProjectCards}
              onRenameProject={onRenameProject}
              sidebarButtons={sidebarButtons}
              onOpenProfilesHub={onOpenProfilesHub}
            />
    
            </>)}

            {/* Chromium-Style 3-Colon (⋮) Menu (Images 2 & 4 Parity) */}
            <ChromiumColonMenu
              sidebarButtons={sidebarButtons}
              onAddPlatform={onAddPlatform}
              onNewProject={onNewProject}
              onObserver={onObserver}
              onNewTab={onNewTab}
              onOpenSettings={onOpenSettings}
              onToggleFullScreen={_onToggleFullScreen}
            />
          </div>
        </div>
    </>
  )
}
