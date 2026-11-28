import React from 'react'

import type { AccountsManagementModalCtx } from './useAccountsHub'

export function NoProfileView({ c }: { c: AccountsManagementModalCtx }): React.JSX.Element | null {
  const { activeSection, currentProfile } = c
  return (
    <>
      {activeSection === 'individual' && !currentProfile && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', justifyContent: 'center', minHeight: '360px', textAlign: 'center' }}>
          <span style={{ fontSize: '42px', opacity: 0.7 }}>👤</span>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--text)', fontWeight: 600 }}>
              No Individual Profiles Created Yet
            </h3>
            <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted)', maxWidth: '420px' }}>
              Individual profiles are private client or project profiles separate from your Global Account (e.g. Rajesh).
              Create an individual profile via <b>+ Profile</b> in the sidebar.
            </p>
          </div>
        </div>
      )}
    </>
  )
}
