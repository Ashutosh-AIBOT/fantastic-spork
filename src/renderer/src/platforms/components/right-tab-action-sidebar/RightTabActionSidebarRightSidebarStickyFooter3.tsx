import React from 'react'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'

export function RightTabActionSidebarRightSidebarStickyFooter3({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element | null {
  const { locked, onReauthenticate, isDashboard, onOpenDashboardSettings, onOpenProjectSettings, activeView, footerBtnStyle } = c
  return (
    <>
        {activeView === 'tab' && !isDashboard && !locked && (
          <div
            className="right-sidebar-sticky-footer"
            style={{
              padding: '12px 16px',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              background: 'rgba(22, 23, 29, 0.95)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              flexShrink: 0
            }}
          >
            {(onOpenProjectSettings || onOpenDashboardSettings) && (
              <button
                type="button"
                onClick={onOpenProjectSettings || onOpenDashboardSettings}
                className="right-sidebar-project-settings-btn"
                data-testid="right-sidebar-sticky-project-settings-btn"
                style={footerBtnStyle('rgba(59, 130, 246, 0.1)', 'rgba(59, 130, 246, 0.3)')}
              >
                <span style={{ fontSize: 18 }}>⚙️</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 650, fontSize: 12.5, color: '#93c5fd' }}>
                    Project Card Settings
                  </div>
                  <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                    Scrape intervals, engine mode & channel matrix
                  </div>
                </div>
              </button>
            )}
    
            {onReauthenticate && (
              <button
                type="button"
                onClick={onReauthenticate}
                className="right-sidebar-reauth-btn"
                data-testid="right-sidebar-reauth-btn"
                style={footerBtnStyle('rgba(239, 68, 68, 0.08)', 'rgba(239, 68, 68, 0.25)')}
              >
                <span style={{ fontSize: 18 }}>🔄</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 650, fontSize: 12.5, color: '#f87171' }}>
                    Re-authenticate Workspace
                  </div>
                  <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                    Refresh session tokens, SSO login, or update credentials
                  </div>
                </div>
              </button>
            )}
          </div>
        )}
    </>
  )
}
