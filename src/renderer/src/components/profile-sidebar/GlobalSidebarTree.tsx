import { ProfileTreeItem } from './ProfileTreeItem'
import type { AppId } from '../../../../shared/types'
import { APP_IDS, profileDisplayLabel, sidebarAppLabel } from '../../../../shared/types'
import { AppIcon } from '../AppIcon'

import type { SidebarCtx } from './use-profile-sidebar'
import { displayWorkspaceName, monogramFromLabel } from './parts'

export function GlobalSidebarTree({ c }: { c: SidebarCtx }): React.JSX.Element | null {
  const { profiles, onOpenWorkspace, showRecentSection, visibleRecents, isCosmicManagedMiddle } = c
  return (
    <>
    {!isCosmicManagedMiddle && (
        <>
          {showRecentSection && visibleRecents.length > 0 ? (
        <div className="recent-strip" aria-label="Recent workspaces">
          <div className="recent-strip-head">
            <p className="recent-label">Recent</p>
          </div>
          <ul className="recent-list">
            {visibleRecents.map((r) => {
              const profile = profiles.find((p) => p.id === r.profileId)
              const profileName = profile ? profileDisplayLabel(profile) : 'Profile'
              const app = APP_IDS.includes(r.appId as AppId) ? (r.appId as AppId) : null
              const live =
                app && profile
                  ? profile.apps[app].availableWorkspaces.find((w) => w.teamId === r.teamId)
                  : undefined
              const pinned =
                app && profile
                  ? profile.apps[app].pinnedWorkspaces.find((w) => w.teamId === r.teamId)
                  : undefined
              const title =
                live?.lastChannelName?.trim() ||
                (live ? displayWorkspaceName(live) : null) ||
                (pinned ? displayWorkspaceName(pinned) : null) ||
                r.label?.trim() ||
                'Workspace'
              return (
                <li key={`${r.profileId}:${r.appId}:${r.teamId}:${r.at}`}>
                  <button
                    type="button"
                    className="recent-item"
                    onClick={() => {
                      // Opening the workspace already activates its profile/app;
                      // a second onSelect here races it and can clear activeAppId.
                      if (app) {
                        onOpenWorkspace(r.profileId, app, r.teamId)
                      }
                    }}
                  >
                    {app ? (
                      <span className="recent-app-chip" aria-hidden>
                        <AppIcon appId={app} className="recent-app-icon" size={11} />
                      </span>
                    ) : (
                      <span className="ws-avatar recent-avatar" aria-hidden>
                        {monogramFromLabel(title)}
                      </span>
                    )}
                    <span className="ws-copy">
                      <span className="ws-title">{title}</span>
                      <span className="ws-sub">
                        {profileName}
                        {app ? ` · ${sidebarAppLabel(app)}` : ''}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    
    
      <ul className="nav-tree">
        {profiles.length === 0 ? (
          <li className="empty-hint">No profiles yet.</li>
        ) : (
          profiles
            .filter((p) => !p.hiddenInSidebar && p.accountScope !== 'observer')
            .map((profile) => {
              return <ProfileTreeItem key={profile.id} c={c} profile={profile} />
            })
        )}
      </ul>
      </>
      )}
    </>
  )
}
