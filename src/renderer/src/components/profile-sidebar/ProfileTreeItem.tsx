import { ProfileAppsList } from './ProfileAppsList'
import { useProfileStore } from '../../hooks/useProfiles'
import { profileDisplayLabel } from '../../../../shared/types'
import { formatUnreadBadge } from '../../lib/unread-badge'

import type { SidebarCtx } from './use-profile-sidebar'
import { ProfileAuthMark } from './parts'


export function ProfileTreeItem({ c, profile }: { c: SidebarCtx; profile: SidebarCtx['profiles'][number] }): React.JSX.Element {
  const { profiles, activeProfileId, onSelect, onDelete, onToggleMute, onReorder, showSidebarItemActions, showSidebarProfileHideButton, setProfileExpanded, renamingId, setRenamingId, renameValue, setRenameValue, dragId, setDragId, isProfileOpen, profileUnread, commitRename } = c
    const profileOpen = isProfileOpen(profile.id)
    const profileActive = profile.id === activeProfileId
    const label = profileDisplayLabel(profile)
    
    return (
      <li
        key={profile.id}
        className={`nav-profile${profileActive ? ' is-active' : ''}${profileOpen ? ' is-open' : ''}${profile.muted ? ' is-muted' : ''}`}
        draggable
        onDragStart={() => setDragId(profile.id)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => {
          if (!dragId || dragId === profile.id) return
          const ids = profiles.map((p) => p.id)
          const from = ids.indexOf(dragId)
          const to = ids.indexOf(profile.id)
          if (from < 0 || to < 0) return
          const next = [...ids]
          next.splice(from, 1)
          next.splice(to, 0, dragId)
          onReorder(next)
          setDragId(null)
        }}
        onDragEnd={() => setDragId(null)}
      >
        <div className="nav-profile-row">
          {renamingId === profile.id ? (
            <input
              className="nav-rename-input"
              value={renameValue}
              autoFocus
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={() => commitRename(profile.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename(profile.id)
                if (e.key === 'Escape') setRenamingId(null)
              }}
            />
          ) : (
            <button
              type="button"
              className="nav-profile-select"
              onClick={() => {
                setProfileExpanded((prev) => ({ ...prev, [profile.id]: !profileOpen }))
                onSelect(profile.id)
              }}
              onDoubleClick={() => {
                setRenamingId(profile.id)
                setRenameValue(profile.customName ?? profile.displayName)
              }}
              title="Double-click to rename · drag to reorder"
            >
              <span className="nav-disclosure" aria-hidden>
                {profileOpen ? '▼' : '▶'}
              </span>
              <span className="nav-profile-name">{label}</span>
              {(profile.isGlobalProfile || profile.id === 'global-account-profile') && (
                <span
                  style={{
                    fontSize: '9.5px',
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: '4px',
                    background: 'var(--accent-soft)',
                    color: 'var(--accent-text)',
                    border: '1px solid color-mix(in srgb, var(--accent) 35%, var(--border))',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em'
                  }}
                >
                  Global
                </span>
              )}
              <ProfileAuthMark googleAuthStatus={profile.googleAuthStatus} />
              {profile.muted ? (
                <span
                  className="mute-mark"
                  title="Desktop notifications muted for this profile"
                >
                  muted
                </span>
              ) : null}
              {formatUnreadBadge(profileUnread(profile.id)) ? (
                <span className="unread-badge" aria-label="Unread">
                  {formatUnreadBadge(profileUnread(profile.id))}
                </span>
              ) : null}
            </button>
          )}
          {showSidebarItemActions && showSidebarProfileHideButton && (
            <button
              type="button"
              className="nav-mute"
              onClick={async (e) => {
                e.stopPropagation()
                try {
                  const updated = await window.api.profiles.setHiddenInSidebar(profile.id, true)
                  useProfileStore.setState((prev) => ({
                    profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
                  }))
                } catch (err) {
                  console.error('Failed to hide profile', err)
                }
              }}
              title="Hide profile from sidebar"
              aria-label={`Hide ${label} from sidebar`}
              style={{ fontSize: '11px', padding: '0 4px', opacity: 0.65 }}
            >
              👁
            </button>
          )}
          <button
            type="button"
            className={`nav-mute${profile.muted ? ' is-muted' : ''}`}
            onClick={() => onToggleMute(profile.id, !profile.muted)}
            title={
              profile.muted
                ? 'Unmute — allow desktop notifications for this profile'
                : 'Mute — silence desktop notifications for this profile'
            }
            aria-pressed={profile.muted}
            aria-label={profile.muted ? 'Unmute notifications' : 'Mute notifications'}
          >
            {profile.muted ? 'Muted' : 'Mute'}
          </button>
          <button
            type="button"
            className="nav-delete"
            onClick={() => onDelete(profile.id)}
            title="Delete profile"
            aria-label={`Delete ${label}`}
          >
            ×
          </button>
        </div>
    
        {profileOpen ? (
          <ProfileAppsList c={c} profile={profile} />
        ) : null}
      </li>
    )
}
