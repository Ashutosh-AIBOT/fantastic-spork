import { XomniLogo } from '../../../components/XomniLogo'
import React from 'react'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'

export function RightTabActionSidebardiv1({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element | null {
  const { locked, onOpenAddPower, onClose, activeTabTitle, isDashboard, onOpenDashboardSettings, onOpenDashboardEdit, onOpenProjectObservability, onOpenTabObservability, activeView, triggerTabObservability, platformIcon, resolvedAgentTitle } = c
  return (
    <>
        <div
          className="u-bb u-s1" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', gap: 8 }}
        >
          <div
            className="right-sidebar-header-title u-text"
            style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 650 }}
          >
            <span style={{ fontSize: 15 }}>
              {activeView === 'tab' ? platformIcon : <XomniLogo size={20} />}
            </span>
            <span>
              {activeView === 'tab' ? (activeTabTitle || 'Current Tab') : resolvedAgentTitle}
            </span>
          </div>
    
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {isDashboard && (onOpenDashboardEdit || onOpenDashboardSettings) && (
              <button
                type="button"
                onClick={onOpenDashboardEdit || onOpenDashboardSettings}
                className="rt-header-btn right-sidebar-settings-btn right-sidebar-dashboard-edit-btn"
                data-testid="right-sidebar-header-dashboard-edit-btn"
                title="Dashboard Edit: Manage visible cards & rule overrides"
                aria-label="Open Dashboard Edit"
              >
                🎛️
              </button>
            )}
    
            {!isDashboard && (onOpenTabObservability || onOpenProjectObservability) && (
              <button
                type="button"
                onClick={() => {
                  if (!isDashboard && activeView === 'tab' && onOpenTabObservability && !locked) {
                    triggerTabObservability('security')
                  } else if (onOpenProjectObservability) {
                    onOpenProjectObservability()
                  } else {
                    onOpenTabObservability?.('security', 'tab')
                  }
                }}
                className="rt-header-btn right-sidebar-observability-btn"
                data-testid="right-sidebar-observability-btn"
                title={(!isDashboard && activeView === 'tab' && !locked) ? 'Current Tab Observability & Security' : 'Project Observability & Security'}
                aria-label="Open Observability & Security"
              >
                🛡️
              </button>
            )}
    
            {onOpenAddPower && (
              <button type="button" onClick={onOpenAddPower} className="rt-header-btn" data-testid="right-sidebar-add-power-btn" title="Add Power: choose what this card may control" aria-label="Add Power">
                ⚡
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rt-header-btn"
              title="Collapse sidebar to rail"
              aria-label="Close sidebar"
            >
              ×
            </button>
          </div>
        </div>
    </>
  )
}
