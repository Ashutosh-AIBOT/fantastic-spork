import { XomniLogo } from '../../../components/XomniLogo'
import React from 'react'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'

export function RightTabActionSidebardiv1({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element | null {
  const { locked, onOpenAddPower, onClose, activeTabTitle, isDashboard, onOpenDashboardSettings, onOpenDashboardEdit, onOpenProjectObservability, onOpenTabObservability, activeView, triggerTabObservability, platformIcon, resolvedAgentTitle, headerBtnStyle } = c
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
                className="right-sidebar-settings-btn right-sidebar-dashboard-edit-btn"
                data-testid="right-sidebar-header-dashboard-edit-btn"
                title="Dashboard Edit: Manage visible cards & rule overrides"
                aria-label="Open Dashboard Edit"
                style={headerBtnStyle}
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
                className="right-sidebar-observability-btn"
                data-testid="right-sidebar-observability-btn"
                title={(!isDashboard && activeView === 'tab' && !locked) ? 'Current Tab Observability & Security' : 'Project Observability & Security'}
                aria-label="Open Observability & Security"
                style={headerBtnStyle}
              >
                🛡️
              </button>
            )}
    
            {onOpenAddPower && (
              <button type="button" onClick={onOpenAddPower} data-testid="right-sidebar-add-power-btn" title="Add Power: choose what this card may control" aria-label="Add Power" style={headerBtnStyle}>
                ⚡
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
