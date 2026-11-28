
import type { AccountsManagementModalCtx } from './useAccountsHub'

export function AccountsHubHeader({ c }: { c: AccountsManagementModalCtx }): React.JSX.Element | null {
  const { onClose, onAddWebsite, onNewProject, onNewProfile, onAddGoogleAccount, profiles, allProjects } = c
  return (
    <>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 24px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface-2)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span style={{ fontSize: '22px' }}>👥</span>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: 'var(--text)' }}>
              All Your Accounts
            </h2>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>
              Unified workspace manager • {profiles.length} connected profiles • {allProjects.length} total projects
            </p>
          </div>
        </div>
      
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {onAddWebsite && (
            <button
              type="button"
              className="btn ghost btn-sm"
              onClick={() => {
                onClose()
                onAddWebsite()
              }}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              🌐 + Website
            </button>
          )}
          {onNewProject && (
            <button
              type="button"
              className="btn ghost btn-sm"
              onClick={() => {
                onClose()
                onNewProject()
              }}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              📁 + Project
            </button>
          )}
          {onNewProfile && (
            <button
              type="button"
              className="btn primary btn-sm"
              onClick={() => {
                onClose()
                onNewProfile()
              }}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              👤 + Profile
            </button>
          )}
          {!onNewProfile && onAddGoogleAccount && (
            <button
              type="button"
              className="btn primary btn-sm"
              onClick={() => {
                onClose()
                onAddGoogleAccount()
              }}
              style={{ fontSize: '12px', padding: '6px 14px' }}
            >
              + Add Google Account
            </button>
          )}
          <button
            type="button"
            className="btn ghost btn-sm"
            onClick={onClose}
            aria-label="Close"
            style={{ fontSize: '13px', color: 'var(--text-muted)' }}
          >
            ✕ Close
          </button>
        </div>
      </header>
    </>
  )
}
