import React from 'react'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'

export function RightTabActionSidebardiv1({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element | null {
  const { locked, onOpenAddPower, onToggleSplitView, isSplitMode, onClose, activeTabTitle, isDashboard, onOpenDashboardSettings, onOpenDashboardEdit, onOpenProjectSettings, onOpenProjectObservability, onOpenProjectCardLogs, onOpenTabObservability, activeView, triggerTabObservability, platformIcon, resolvedAgentTitle, headerBtnStyle } = c
  return (
    <>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(255, 255, 255, 0.02)',
            gap: 8
          }}
        >
          <div
            className="right-sidebar-header-title"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              fontWeight: 650,
              color: '#f8fafc'
            }}
          >
            <span style={{ fontSize: 15 }}>
              {activeView === 'tab' ? platformIcon : '🤖'}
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
                className="right-sidebar-settings-btn right-sidebar-dashboard-edit-btn"
                data-testid="right-sidebar-header-dashboard-edit-btn"
                title="Dashboard Edit: Manage visible cards & rule overrides"
                aria-label="Open Dashboard Edit"
                style={headerBtnStyle}
              >
                🎛️
              </button>
            )}
    
            {onOpenProjectCardLogs && (
              <button
                type="button"
                onClick={onOpenProjectCardLogs}
                className="right-sidebar-logs-btn right-sidebar-project-logs-btn"
                data-testid="right-sidebar-header-project-logs-btn"
                title="Project Card Logs (15m)"
                aria-label="Open Project Card Logs"
                style={headerBtnStyle}
              >
                📜
              </button>
            )}
    
            {(onOpenTabObservability || onOpenProjectObservability) && !(locked && activeView === 'tab') && (
              <button
                type="button"
                onClick={() => {
                  if (!isDashboard && activeView === 'tab' && onOpenTabObservability) {
                    triggerTabObservability('security')
                  } else if (onOpenProjectObservability) {
                    onOpenProjectObservability()
                  } else {
                    onOpenTabObservability?.('security', 'tab')
                  }
                }}
                className="right-sidebar-observability-btn"
                data-testid="right-sidebar-observability-btn"
                title={(!isDashboard && activeView === 'tab') ? 'Current Tab Observability & Security' : 'Project Observability & Security'}
                aria-label="Open Observability & Security"
                style={headerBtnStyle}
              >
                🛡️
              </button>
            )}
    
            {onToggleSplitView && !isDashboard && (
              <button type="button" onClick={onToggleSplitView} data-testid="right-sidebar-split-btn" aria-pressed={isSplitMode} title={isSplitMode ? 'Close split view' : 'Split view: tab and agent side by side'} aria-label="Toggle split view" style={headerBtnStyle}>
                ◫
              </button>
            )}

            {onOpenAddPower && !isDashboard && (
              <button type="button" onClick={onOpenAddPower} data-testid="right-sidebar-add-power-btn" title="Add Power: choose what this card may control" aria-label="Add Power" style={headerBtnStyle}>
                ⚡
              </button>
            )}

            {(onOpenProjectSettings || onOpenDashboardSettings) && (
              <button
                type="button"
                onClick={onOpenProjectSettings || onOpenDashboardSettings}
                className="right-sidebar-settings-btn right-sidebar-project-settings-btn"
                data-testid="right-sidebar-header-project-settings-btn"
                title="Project Card Settings"
                aria-label="Open Project Card Settings"
                style={headerBtnStyle}
              >
                ⚙️
              </button>
            )}
    
            <button
              type="button"
              onClick={onClose}
              style={headerBtnStyle}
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
