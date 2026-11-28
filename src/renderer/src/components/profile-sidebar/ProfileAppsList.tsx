import { useProfileStore } from '../../hooks/useProfiles'
import { APP_IDS, appSupportsWorkspaces, isGlobalAccountProfile, sidebarAppLabel } from '../../../../shared/types'
import { formatUnreadBadge, unreadKey } from '../../lib/unread-badge'
import { AppIcon } from '../AppIcon'

import type { SidebarCtx } from './use-profile-sidebar'
import { AppStatusMark, WorkspaceBranch, platformStatusDot } from './parts'



export function ProfileAppsList({ c, profile }: { c: SidebarCtx; profile: SidebarCtx['profiles'][number] }): React.JSX.Element {
  const { activeProfileId, activeAppId, selectedTeamId, unreadCounts, onSelect, onSelectApp, onOpenInSplit, onOpenWorkspace, onPinFromAvailable, onUnpin, activeCustomLinkId, onSelectCustomLink, baseAppLayout, showSidebarItemActions, setAppExpanded, presetToolLinks, isAppOpen } = c
  const profileActive = profile.id === activeProfileId
  return (
    <>
      <ul className="nav-apps">
        {APP_IDS.filter((appId) => {
          if (baseAppLayout === 'none') {
            // In Option 0 (None): show only if actively signed in or has workspaces
            const session = profile.apps[appId]
            return session.sessionStatus === 'signed-in' || (session.availableWorkspaces?.length ?? 0) > 0
          }
          return true
        }).map((appId) => {
          const session = profile.apps[appId]
          const appOpen = isAppOpen(profile.id, appId)
          const appActive = profileActive && activeAppId === appId
          const signedIn = session.sessionStatus === 'signed-in'
          const supportsWorkspaces = appSupportsWorkspaces(appId)
      
          return (
            <li
              key={appId}
              className={`nav-app${appActive ? ' is-active' : ''}${appOpen ? ' is-open' : ''}`}
              onContextMenu={(e) => {
                e.preventDefault()
                onOpenInSplit(profile.id, appId)
              }}
            >
              <div className="nav-app-row">
                <button
                  type="button"
                  className="nav-app-select"
                  onClick={() => {
                    onSelectApp(profile.id, appId)
                    if (signedIn && supportsWorkspaces) {
                      setAppExpanded((prev) => ({
                        ...prev,
                        [`${profile.id}:${appId}`]: true
                      }))
                    }
                  }}
                  title="Right-click: open in split"
                >
                  <AppIcon appId={appId} className="nav-app-icon" size={12} />
                  <span className="nav-app-label">{sidebarAppLabel(appId)}</span>
                  <AppStatusMark status={session.sessionStatus} />
                  {(() => {
                    const st = platformStatusDot(session.sessionStatus)
                    return (
                      <span
                        className={`platform-status-dot platform-status-${st.kind}`}
                        title={st.label}
                        aria-label={st.label}
                      />
                    )
                  })()}
                  {formatUnreadBadge(unreadCounts[unreadKey(profile.id, appId)] ?? 0) ? (
                    <span className="unread-badge" aria-label="Unread">
                      {formatUnreadBadge(unreadCounts[unreadKey(profile.id, appId)] ?? 0)}
                    </span>
                  ) : null}
                </button>
              </div>
      
              {appOpen && signedIn && supportsWorkspaces ? (
                <WorkspaceBranch
                  profileId={profile.id}
                  appId={appId}
                  session={session}
                  selectedTeamId={appActive ? selectedTeamId : null}
                  onOpenWorkspace={onOpenWorkspace}
                  onPin={onPinFromAvailable}
                  onUnpin={onUnpin}
                />
              ) : null}
            </li>
          )
        })}
      
        {/* Dynamic Base Preset Tools (e.g. Claude, ChatGPT) when extended/full layout is active */}
        {presetToolLinks.map((preset) => {
          const isLinkActive =
            profileActive && activeCustomLinkId === `preset:${preset.id}`
      
          return (
            <li
              key={`preset:${preset.id}`}
              className={`nav-app${isLinkActive ? ' is-active' : ''}`}
              style={{ position: 'relative' }}
            >
              <div className="nav-app-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: '4px' }}>
                <button
                  type="button"
                  className="nav-app-select"
                  onClick={() => {
                    onSelect(profile.id)
                    onSelectCustomLink?.(profile.id, {
                      id: `preset:${preset.id}`,
                      name: preset.name,
                      url: preset.url!,
                      order: 0,
                      partition: `persist:profile-${profile.id}-link-preset-${preset.id}`,
                      createdAt: ''
                    })
                  }}
                  title={`Open ${preset.name} (${preset.url})`}
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <span
                    style={{
                      fontSize: '0.82rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '16px',
                      marginRight: '2px'
                    }}
                  >
                    {preset.icon || '🌐'}
                  </span>
                  <span className="nav-app-label" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {preset.name}
                  </span>
                </button>
              </div>
            </li>
          )
        })}
      
        {/* Custom Links Rows - strictly for Global Account Profiles */}
        {isGlobalAccountProfile(profile) && (profile.customLinks ?? [])
          .filter((link) => !link.hiddenInSidebar)
          .map((link) => {
            const isLinkActive =
              profileActive && activeCustomLinkId === link.id
      
            return (
              <li
                key={link.id}
                className={`nav-app${isLinkActive ? ' is-active' : ''}`}
                style={{ position: 'relative' }}
              >
                <div className="nav-app-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: '4px' }}>
                  <button
                    type="button"
                    className="nav-app-select"
                    onClick={() => {
                      onSelect(profile.id)
                      onSelectCustomLink?.(profile.id, link)
                    }}
                    title={`Open ${link.name} (${link.url})`}
                    style={{ flex: 1, minWidth: 0 }}
                  >
                    <span
                      style={{
                        fontSize: '0.82rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '16px',
                        marginRight: '2px'
                      }}
                    >
                      🌐
                    </span>
                    <span className="nav-app-label" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {link.name}
                    </span>
                  </button>
      
                  {/* Hover / Direct Actions: Hide (👁) and Remove (✕) */}
                  {showSidebarItemActions && (
                    <div className="nav-item-actions" style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation()
                          try {
                            const updated = await window.api.profiles.setLinkHiddenInSidebar(profile.id, link.id, true)
                            useProfileStore.setState((prev) => ({
                              profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
                            }))
                          } catch (err) {
                            console.error('Failed to hide link', err)
                          }
                        }}
                        title="Hide from sidebar"
                        aria-label={`Hide ${link.name}`}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-muted)',
                          fontSize: '11px',
                          padding: '2px 4px',
                          borderRadius: '3px'
                        }}
                      >
                        👁
                      </button>
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation()
                          try {
                            const updated = await window.api.profiles.removeCustomLink(profile.id, link.id)
                            useProfileStore.setState((prev) => ({
                              profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
                            }))
                          } catch (err) {
                            console.error('Failed to remove link', err)
                          }
                        }}
                        title="Remove website link"
                        aria-label={`Remove ${link.name}`}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-muted)',
                          fontSize: '13px',
                          lineHeight: 1,
                          padding: '2px 4px',
                          borderRadius: '3px'
                        }}
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
      </ul>
    </>
  )
}
