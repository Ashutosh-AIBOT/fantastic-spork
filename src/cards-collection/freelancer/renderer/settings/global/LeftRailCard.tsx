import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function LeftRailCard({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { settings, onChangeSettings } = c
  return (
      <div
        style={{
          background: 'var(--surface-1)',
          padding: '18px 20px',
          borderRadius: '10px',
          border: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>
              📑 Left Sidebar Navigation Rail
            </h4>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
              Items, shortcuts, and inputs rendered inside the left sidebar body
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'color-mix(in srgb, var(--info) 15%, transparent)',
              color: 'var(--info)',
              border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)'
            }}
          >
            Left Sidebar
          </span>
        </div>
  
        <div className="settings-row" style={{ opacity: 0.9 }}>
          <span>
            Dashboard &amp; Projects
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Permanent anchor — always visible
            </span>
          </span>
          <span style={{ fontSize: '11px', color: 'var(--success)', fontWeight: 600 }}>Permanent</span>
        </div>
  
        <label className="settings-row">
          <span>
            Show Recent Workspaces
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Quick access strip showing recently active workspaces below Dashboard
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.showRecentSection ?? true}
            onChange={(e) =>
              onChangeSettings({ showRecentSection: e.target.checked })
            }
          />
        </label>
  
  
        <label className="settings-row">
          <span>
            Show Google Email Sign-In in Sidebar
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Display Google email input and Continue with Google button in the left sidebar
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.showGoogleEmailInputInSidebar ?? false}
            onChange={(e) =>
              onChangeSettings({ showGoogleEmailInputInSidebar: e.target.checked })
            }
          />
        </label>
  
        <label className="settings-row">
          <span>
            Show &quot;Observer View&quot; Header in Sidebar
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Display a subtle &quot;OBSERVER VIEW&quot; divider label above the bottom 6 sidebar action buttons
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.showObserverViewHeader ?? false}
            onChange={(e) =>
              onChangeSettings({ showObserverViewHeader: e.target.checked })
            }
          />
        </label>
  
        <label className="settings-row">
          <span>
            Show &quot;Profile&quot; Navigation Button
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Show the &quot;All Profiles&quot; (or &quot;Profile&quot;) quick navigation button in the sidebar
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.showSidebarProfileNavButton ?? settings.showCosmicProfileNavButtons ?? true}
            onChange={(e) =>
              onChangeSettings({
                showSidebarProfileNavButton: e.target.checked
              })
            }
          />
        </label>
  
        <label className="settings-row">
          <span>
            Show &quot;Dashboard&quot; Navigation Button
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Show the &quot;Full Dashboard&quot; (or &quot;Dashboard&quot;) quick navigation button in the sidebar
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.showSidebarDashboardNavButton ?? settings.showCosmicProfileNavButtons ?? true}
            onChange={(e) =>
              onChangeSettings({
                showSidebarDashboardNavButton: e.target.checked
              })
            }
          />
        </label>
  
        <label className="settings-row">
          <span>
            Show Quick Actions on Sidebar Items
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Show hide (👁) and remove (×) action buttons when hovering over custom links in the sidebar
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.showSidebarItemActions ?? true}
            onChange={(e) =>
              onChangeSettings({ showSidebarItemActions: e.target.checked })
            }
          />
        </label>
  
        <label className="settings-row">
          <span>
            Show &quot;Hide&quot; Button on Profile Headers in Sidebar
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Display the eye hide button (👁) next to profile names in the main sidebar. Disabled by default to prevent accidental profile hiding.
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.showSidebarProfileHideButton ?? false}
            onChange={(e) =>
              onChangeSettings({ showSidebarProfileHideButton: e.target.checked })
            }
          />
        </label>
      </div>
  )
}
