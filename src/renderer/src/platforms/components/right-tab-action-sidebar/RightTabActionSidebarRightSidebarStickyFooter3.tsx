import React from 'react'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'

export function RightTabActionSidebarRightSidebarStickyFooter3({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element | null {
  const { locked, onReauthenticate, isDashboard, activeView, footerBtnStyle } = c
  return (
    <>
        {activeView === 'tab' && !isDashboard && !locked && (
          <div
            className="right-sidebar-sticky-footer u-bt u-s1"
            style={{ padding: '12px 16px', backdropFilter: 'blur(8px)', display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}
          >
            {onReauthenticate && (
              <button
                type="button"
                onClick={onReauthenticate}
                className="right-sidebar-reauth-btn"
                data-testid="right-sidebar-reauth-btn"
                style={footerBtnStyle('color-mix(in srgb, var(--danger) 8%, transparent)', 'color-mix(in srgb, var(--danger) 25%, transparent)')}
              >
                <span style={{ fontSize: 18 }}>🔄</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="u-bad" style={{ fontWeight: 650, fontSize: 12.5 }}>
                    Re-authenticate Workspace
                  </div>
                  <div className="u-muted" style={{ fontSize: 10.5 }}>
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
