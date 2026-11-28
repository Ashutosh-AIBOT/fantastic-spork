import React from 'react'
import { DeleteConfirmNoticeModal } from './DeleteConfirmNoticeModal'

export type HubNavSection = 'observer' | 'global' | 'individual'

import { useAccountsHub, type AccountsManagementModalProps } from './accounts-hub/useAccountsHub'
import { AccountsHubHeader } from './accounts-hub/AccountsHubHeader'
import { AccountsHubNav } from './accounts-hub/AccountsHubNav'
import { NoProfileView } from './accounts-hub/NoProfileView'
import { ProfileWorkspaceView } from './accounts-hub/ProfileWorkspaceView'
import { ObserverView } from './accounts-hub/ObserverView'
import { GlobalAccountsView } from './accounts-hub/GlobalAccountsView'

export type { AccountsManagementModalProps }

export function AccountsManagementModal(props: AccountsManagementModalProps): React.JSX.Element | null {
  const c = useAccountsHub(props)
  const { open, onClose, errorMsg, activeSection, deleteTarget, setDeleteTarget, handleConfirmCardDelete, handleConfirmProfileDelete } = c
  if (!open) return null

  return (
    <div className="add-platform-backdrop" onClick={onClose}>
      <div
        className="add-platform-panel accounts-hub-panel"
        style={{
          width: 'min(1440px, 98vw)',
          height: 'min(92vh, 920px)',
          maxHeight: 'min(92vh, 920px)',
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Accounts and Workspaces Hub"
      >
        {/* Top Navbar Header */}
        <AccountsHubHeader c={c} />

        {errorMsg && (
          <div
            style={{
              padding: '8px 16px',
              background: 'color-mix(in srgb, var(--danger) 15%, transparent)',
              borderBottom: '1px solid color-mix(in srgb, var(--danger) 30%, transparent)',
              color: 'var(--danger)',
              fontSize: '0.85rem'
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* 2-Column Main Workspace Area */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Left Hub Navigation Rail */}
          <AccountsHubNav c={c} />

          {/* Right Main Content Panel */}
          <main
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '24px 32px',
              background: 'var(--bg)',
              display: 'flex',
              flexDirection: 'column',
              gap: '24px'
            }}
          >
            {/* VIEW 1: OBSERVER */}
            {activeSection === 'observer' && <ObserverView c={c} />}

            {/* VIEW 2: GLOBAL ACCOUNTS OVERVIEW */}
            {activeSection === 'global' && <GlobalAccountsView c={c} />}

            {/* VIEW 3: INDIVIDUAL PROFILE WORKSPACE & CARDS */}
            <NoProfileView c={c} />

            <ProfileWorkspaceView c={c} />
          </main>
        </div>
      </div>

      <DeleteConfirmNoticeModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        target={deleteTarget}
        onConfirmCardDelete={handleConfirmCardDelete}
        onConfirmProfileDelete={handleConfirmProfileDelete}
      />
    </div>
  )
}

export default AccountsManagementModal
