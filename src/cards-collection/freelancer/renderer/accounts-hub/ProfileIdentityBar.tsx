import { profileDisplayLabel } from '../../../../shared/types'
import { reverifyProfile } from '../../../../renderer/src/lib/reverify'

import type { AccountsManagementModalCtx } from './useAccountsHub'

export function ProfileIdentityBar({ c }: { c: AccountsManagementModalCtx }): React.JSX.Element | null {
  const { onClose, activeProfileId, setDeleteTarget, currentProfile, allProjects, handleToggleSidebarVisibility } = c
  return (
    <>
      <div
        style={{
          background: 'var(--surface-1)',
          border: '1px solid var(--border)',
          borderRadius: '10px',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: currentProfile.avatarColor || 'var(--info)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '16px',
              color: 'var(--text)'
            }}
          >
            {currentProfile.displayName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text)' }}>
                {profileDisplayLabel(currentProfile)}
              </h3>
              {currentProfile.id === activeProfileId && (
                <span style={{ fontSize: '10px', fontWeight: 650, color: 'var(--info)', background: 'color-mix(in srgb, var(--info) 15%, transparent)', padding: '2px 6px', borderRadius: '4px' }}>
                  CURRENT ACTIVE
                </span>
              )}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {currentProfile.displayName} • Google {currentProfile.googleAuthStatus}
            </div>
          </div>
        </div>
            
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className={`btn ${currentProfile.hiddenInSidebar ? 'ghost' : 'primary'} btn-sm`}
            style={{ fontSize: '12px', padding: '6px 12px' }}
            onClick={() => handleToggleSidebarVisibility(currentProfile)}
            title="Toggle visibility in left sidebar"
          >
            {currentProfile.hiddenInSidebar ? '🚫 Hidden in sidebar' : '👁 Shown in sidebar'}
          </button>
          <button
            type="button"
            className="btn ghost btn-sm"
            style={{ fontSize: '12px', padding: '6px 12px' }}
            data-testid="profile-reverify"
            onClick={() => { void reverifyProfile(currentProfile.id, onClose) }}
            title="Sign in to Google again for this profile. The new Google session is shared to all its cards."
          >
            🔄 {currentProfile.googleAuthStatus === 'signed-in' ? 'Sign in again' : 'Sign in with Google'}
          </button>
          <button
            type="button"
            className="btn ghost btn-sm"
            style={{
              fontSize: '12px',
              padding: '6px 12px',
              color: 'var(--danger)',
              border: '1px solid color-mix(in srgb, var(--danger) 30%, transparent)',
              background: 'color-mix(in srgb, var(--danger) 8%, transparent)',
              cursor: 'pointer'
            }}
            onClick={() => {
              const linkedCards = allProjects
                .filter((p) => p.profileId === currentProfile.id)
                .map((p) => ({ id: p.id, name: p.name || p.teamName || 'Card' }))
              setDeleteTarget({
                type: 'profile',
                profile: {
                  id: currentProfile.id,
                  name: profileDisplayLabel(currentProfile),
                  email: currentProfile.displayName,
                  cards: linkedCards
                }
              })
            }}
            title="Permanently delete this profile"
          >
            🗑️ Delete Profile
          </button>
        </div>
      </div>
    </>
  )
}
