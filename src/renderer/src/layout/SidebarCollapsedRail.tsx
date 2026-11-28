import React from 'react'
import type { AppSettings } from '../../../shared/ipc-contract'
import type { DashboardProject } from '../../../shared/dashboard-contract'
import type { SettingsTabKey } from '../../../cards-collection/freelancer/renderer'
import { XomniLogo } from '../components/XomniLogo'
import { useDashboardStore } from '../hooks/useDashboard'
import { modKey } from '../lib/shortcut-label'

interface SidebarCollapsedRailProps {
  settings: AppSettings
  sidebarPanelMode: 'projects' | 'xomni'
  activeCardProject: DashboardProject | null
  snapshot: any
  setSidebarPanelMode: (mode: 'projects' | 'xomni') => void
  setSidebarCollapsed: (collapsed: boolean) => void
  onOpenSettings: (tab: SettingsTabKey) => void
}

/** Narrow icon strip shown when the main sidebar is collapsed, preserving Projects, Xomni, and Settings toggles. */
export function SidebarCollapsedRail({
  settings,
  sidebarPanelMode,
  activeCardProject,
  snapshot,
  setSidebarPanelMode,
  setSidebarCollapsed,
  onOpenSettings
}: SidebarCollapsedRailProps): React.JSX.Element {
  return (
    <aside
      className={`sidebar-rail flex flex-col items-center justify-between py-2 shrink-0 ${
        settings.sidebarCollapsed ? 'is-collapsed' : ''
      }`}
      style={{
        width: settings.sidebarCollapsed ? 48 : 0,
        display: settings.sidebarCollapsed ? 'flex' : 'none'
      }}
      aria-label="Collapsed Sidebar Navigation Rail"
      aria-hidden={!settings.sidebarCollapsed}
    >
      <div className="sidebar-rail-top flex flex-col items-center gap-2 w-full pt-1">
        <button
          type="button"
          className={`sidebar-rail-btn ${sidebarPanelMode === 'projects' && !settings.sidebarCollapsed ? 'active' : ''}`}
          onClick={() => {
            if (settings.sidebarCollapsed || sidebarPanelMode !== 'projects') {
              setSidebarPanelMode('projects')
              setSidebarCollapsed(false)
            } else {
              setSidebarCollapsed(true)
            }
          }}
          title={`Projects & Profiles (${modKey()}B)`}
          aria-label="Projects & Profiles (Main Sidebar)"
          tabIndex={settings.sidebarCollapsed ? 0 : -1}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
        </button>

        <button
          type="button"
          className={`sidebar-rail-btn ${sidebarPanelMode === 'xomni' && !settings.sidebarCollapsed ? 'active' : ''}`}
          onClick={() => {
            if (!activeCardProject && (snapshot?.projects?.length ?? 0) > 0) {
              const firstP = snapshot!.projects[0].project
              useDashboardStore.getState().setCosmicNavigation(firstP.profileId, firstP.id)
            }
            if (settings.sidebarCollapsed || sidebarPanelMode !== 'xomni') {
              setSidebarPanelMode('xomni')
              setSidebarCollapsed(false)
            } else {
              setSidebarCollapsed(true)
            }
          }}
          title={`Talk to Project Agent (Xomni)${activeCardProject ? ` · ${activeCardProject.name || activeCardProject.teamName}` : ''}`}
          aria-label="Talk to Project Agent (Xomni)"
          tabIndex={settings.sidebarCollapsed ? 0 : -1}
        >
          <XomniLogo size={21} />
        </button>
      </div>

      <div className="sidebar-rail-bottom flex flex-col items-center mt-auto pb-1 w-full">
        <button
          type="button"
          className="sidebar-rail-btn"
          onClick={() => onOpenSettings('general')}
          title="Settings"
          aria-label="Settings"
          tabIndex={settings.sidebarCollapsed ? 0 : -1}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>
    </aside>
  )
}
