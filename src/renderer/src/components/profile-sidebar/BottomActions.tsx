import { OpenHubsButton } from '../../../../hubs/ui'

import type { SidebarCtx } from './use-profile-sidebar'

export function BottomActions({ c }: { c: SidebarCtx }): React.JSX.Element | null {
  const { onAddPlatform, onNewProject, onNewProfile, onObserver, onOpenAccountsSettings, onOpenProfilesHub, showObserverViewHeader, sidebarButtons } = c
  return (
    <>
      <div
        className="sidebar-bottom-actions-pinned"
        style={{
          marginTop: 'auto',
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          flexShrink: 0,
          padding: '4px 8px 8px 8px'
        }}
      >
        {/* Observer View Header — shown only when enabled in Settings */}
        {showObserverViewHeader && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 4px 2px',
              marginTop: '6px',
              userSelect: 'none'
            }}
            aria-label="Observer View section"
          >
            <div style={{ flex: 1, height: '1px', background: 'rgba(255, 255, 255, 0.08)' }} />
            <span
              style={{
                fontSize: '9.5px',
                fontWeight: 700,
                color: '#64748b',
                letterSpacing: '0.08em',
                textTransform: 'uppercase'
              }}
            >
              Observer View
            </span>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255, 255, 255, 0.08)' }} />
          </div>
        )}
    
        <div className="nav-action-compact-container">
          {/* Configurable Action: + Website */}
          {Boolean(sidebarButtons.addWebsite) && onAddPlatform ? (
            <button
              type="button"
              className="nav-action-compact-btn nav-btn-prominent"
              onClick={onAddPlatform}
              title="Add Website or Web Platform"
              aria-label="Add Website"
            >
              <span className="nav-btn-icon" style={{ fontSize: '14px' }}>🌐</span>
              <span className="nav-btn-text" style={{ fontWeight: 650 }}>+ Website</span>
            </button>
          ) : null}
    
          {/* Configurable Action: + Freelancer Project Card */}
          {Boolean(sidebarButtons.newProject) && onNewProject ? (
            <button
              type="button"
              className="nav-action-compact-btn"
              onClick={onNewProject}
              title="Create New Freelancer Project Card"
              aria-label="New Freelancer Project Card"
            >
              <span className="nav-btn-icon">📁</span>
              <span className="nav-btn-text">+ Freelancer</span>
            </button>
          ) : null}
    
          {/* Configurable Action: + Profile */}
          {Boolean(sidebarButtons.newProfile) && onNewProfile ? (
            <button
              type="button"
              className="nav-action-compact-btn"
              onClick={onNewProfile}
              title="Create New Profile / Account"
              aria-label="New Profile"
            >
              <span className="nav-btn-icon">👤</span>
              <span className="nav-btn-text">+ Profile</span>
            </button>
          ) : null}
    
          {/* Permanent Action: ⚙️ Settings */}
          {onOpenAccountsSettings && (
            <button
              type="button"
              className="nav-action-compact-btn nav-settings-btn"
              onClick={onOpenAccountsSettings}
              title="Global Settings Hub"
              aria-label="Settings"
            >
              <span className="nav-btn-icon">⚙️</span>
              <span className="nav-btn-text">Settings</span>
            </button>
          )}
    
          {/* Configurable Action: 🔭 Observer */}
          {Boolean(sidebarButtons.observer) && onObserver ? (
            <button
              type="button"
              className="nav-action-compact-btn"
              onClick={onObserver}
              title="Observer Mode &amp; Channels"
              aria-label="Observer"
            >
              <span className="nav-btn-icon">🔭</span>
              <span className="nav-btn-text">Observer</span>
            </button>
          ) : null}
    
          {/* Configurable Action: 👥 Profiles */}
          {Boolean(sidebarButtons.profilesHub) ? (
            <button
              type="button"
              className="nav-action-compact-btn"
              onClick={onOpenProfilesHub || onOpenAccountsSettings}
              title="Profiles &amp; Accounts Management"
              aria-label="Profiles"
            >
              <span className="nav-btn-icon">👥</span>
              <span className="nav-btn-text">Profiles</span>
            </button>
          ) : null}
          <OpenHubsButton />
        </div>
      </div>
    </>
  )
}
