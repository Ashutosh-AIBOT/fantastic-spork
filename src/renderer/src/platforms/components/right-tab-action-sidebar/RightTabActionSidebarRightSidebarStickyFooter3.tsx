import React from 'react'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'

export function RightTabActionSidebarRightSidebarStickyFooter3({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element | null {
  const { locked, onReauthenticate, isDashboard, activeView } = c
  return (
    <>
        {activeView === 'tab' && !isDashboard && !locked && (
          <div
            className="right-sidebar-sticky-footer u-bt u-s1 s-b5c08d7b"
          >
            {onReauthenticate && (
              <button
                type="button"
                onClick={onReauthenticate}
                className="right-sidebar-reauth-btn"
                data-testid="right-sidebar-reauth-btn"
              >
                <span className="s-ebd2c730">🔄</span>
                <div className="s-8b4ab7f0">
                  <div className="u-bad s-3cf765e1">
                    Re-authenticate Workspace
                  </div>
                  <div className="u-muted s-38bd35bc">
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
