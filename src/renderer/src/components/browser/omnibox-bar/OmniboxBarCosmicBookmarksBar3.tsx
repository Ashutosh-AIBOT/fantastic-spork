import React from 'react'
import { SidebarPanelIcon } from '../../SidebarPanelIcon'
import type { OmniboxBarCtx } from './useOmniboxBar'
import { SplitModeIcon } from './parts'
import { CountryBar } from '../../country/CountryBar'

export function OmniboxBarCosmicBookmarksBar3({ c }: { c: OmniboxBarCtx }): React.JSX.Element | null {
  const { activeProjectId, sidebarCollapsed, onToggleSidebar, onToggleRightSidebar, rightSidebarOpen, sidebarLook, showLookSwitcher, onSelectLook, pinnedProjects, onSelectPinnedProject, isSocialChat, lookDropdownOpen, setLookDropdownOpen, effectiveSplitMode, effectiveCycleSplit, effectiveSplitAvailable, lookDropdownRef } = c
  return (
    <>
        <div className="cosmic-bookmarks-bar" aria-label="Bookmarks bar">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className={`cosmic-bookmark-toggle-btn ${sidebarCollapsed ? 'is-collapsed' : 'is-expanded'}`}
              title={sidebarCollapsed ? 'Show sidebar (Ctrl+B)' : 'Hide sidebar (Ctrl+B)'}
              aria-label={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            >
              <SidebarPanelIcon collapsed={sidebarCollapsed} />
            </button>
          )}
          {showLookSwitcher && onSelectLook && (
            <div className="cosmic-look-dropdown-container" ref={lookDropdownRef}>
              <button
                type="button"
                onClick={() => setLookDropdownOpen(!lookDropdownOpen)}
                className="cosmic-look-dropdown-btn"
                title="Switch Sidebar View Look (Basic, Cosmic)"
                aria-label="Switch sidebar look"
                aria-expanded={lookDropdownOpen}
              >
                <span className="cosmic-look-arrow">▾</span>
                <span className="cosmic-look-label">
                  {sidebarLook === 'new-cosmic' ? 'Cosmic' : sidebarLook.charAt(0).toUpperCase() + sidebarLook.slice(1)}
                </span>
              </button>
              {lookDropdownOpen && (
                <div className="cosmic-look-dropdown-menu" role="menu">
                  {(['basic', 'new-cosmic'] as const).map((lk) => {
                    const label = lk === 'new-cosmic' ? 'Cosmic' : lk.charAt(0).toUpperCase() + lk.slice(1)
                    return (
                      <button
                        key={lk}
                        type="button"
                        className={`cosmic-look-dropdown-item ${sidebarLook === lk ? 'is-active' : ''}`}
                        onClick={() => {
                          onSelectLook(lk)
                          setLookDropdownOpen(false)
                        }}
                        role="menuitem"
                      >
                        <span>{label}</span>
                        {sidebarLook === lk && <span className="cosmic-look-check">✓</span>}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
          <div className="cosmic-bookmarks-divider" />
          <CountryBar />
          <div className="cosmic-bookmarks-scroll">
            {pinnedProjects && pinnedProjects.length > 0 ? (
              pinnedProjects.map((proj) => {
                const isActive = activeProjectId === proj.id
                const name = proj.name || proj.teamName || 'Project'
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => onSelectPinnedProject?.(proj.id)}
                    className={`cosmic-bookmark-item cosmic-bookmark-project-card ${isActive ? 'is-active' : ''}`}
                    title={`Open ${name} workspace`}
                  >
                    <span className="cosmic-bookmark-proj-icon">📌</span>
                    <span className="cosmic-bookmark-proj-name">{name}</span>
                  </button>
                )
              })
            ) : (
              <span
                className="cosmic-bookmarks-empty-hint"
                style={{
                  fontSize: '11px',
                  color: '#64748b',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '0 4px',
                  userSelect: 'none'
                }}
              >
                <span>📌</span>
                <span>Pin project cards from the sidebar to bookmark them here</span>
              </span>
            )}
          </div>
    
          {/* Right side of Bookmarks Bar: Split Mode Toggle & Right Sidebar Collapse Toggle */}
          <div className="cosmic-bookmarks-right-actions">
            <button
              type="button"
              onClick={effectiveCycleSplit}
              disabled={!effectiveSplitAvailable}
              className={`cosmic-bookmark-toggle-btn cosmic-bookmark-split-btn ${effectiveSplitMode !== 'normal' ? 'is-active' : ''}`}
              title={
                isSocialChat
                  ? effectiveSplitMode === 'normal'
                    ? 'Mode 1: Dedicated Social Agent (100%) — Click for Split View'
                    : effectiveSplitMode === 'split'
                      ? 'Mode 2: Split View (Embed + Agent) — Click for Live Embed Only'
                      : 'Mode 3: Live Embed Only (100%) — Click for Dedicated Agent'
                  : effectiveSplitMode === 'normal'
                    ? 'Mode 1: Normal (100% Platform) — Click for Split View'
                    : effectiveSplitMode === 'split'
                      ? 'Mode 2: Split View (Platform + Agent) — Click for Agent Only'
                      : 'Mode 3: Agent Only — Click for Normal View'
              }
              aria-label={
                isSocialChat
                  ? `Split View: ${effectiveSplitMode} (Social Agent)`
                  : `Split View: ${effectiveSplitMode}`
              }
            >
              <SplitModeIcon mode={effectiveSplitMode} />
              <span className="cosmic-split-label">Split</span>
            </button>
            {onToggleRightSidebar && (
              <button
                type="button"
                onClick={onToggleRightSidebar}
                className={`cosmic-bookmark-toggle-btn cosmic-bookmark-toggle-right ${rightSidebarOpen ? 'is-expanded' : 'is-collapsed'}`}
                title={rightSidebarOpen ? 'Collapse right sidebar to slim rail' : 'Expand right sidebar (Current Tab & Agent)'}
                aria-label={rightSidebarOpen ? 'Hide control sidebar' : 'Show control sidebar'}
              >
                <SidebarPanelIcon collapsed={!rightSidebarOpen} flip />
              </button>
            )}
          </div>
        </div>
    </>
  )
}
