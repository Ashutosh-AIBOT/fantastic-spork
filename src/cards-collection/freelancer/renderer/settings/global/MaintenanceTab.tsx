import React from 'react'
import { modKey } from '../../../../../renderer/src/lib/shortcut-label'
import type { SettingsCtx } from './use-settings-state'

export function MaintenanceTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { onClearAllProfiles, onExportProfiles, onImportProfiles, onAdminLogout } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header>
          <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--text)' }}>
            System & Maintenance
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            Profile backup, updates, session resets, and admin credential control.
          </p>
        </header>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            background: 'var(--surface-1)',
            padding: '20px',
            borderRadius: '10px',
            border: '1px solid var(--border)'
          }}
        >
          <div className="settings-actions" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              type="button"
              className="btn secondary"
              onClick={onExportProfiles}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              📦 Export profiles & configuration
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={onImportProfiles}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              📥 Import profiles & configuration
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                void window.api.app.checkUpdates().then((r) => {
                  window.alert(r.message)
                })
              }}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              🔄 Check for updates
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                if (
                  window.confirm(
                    'Remove all profiles and their local sessions? This cannot be undone.'
                  )
                ) {
                  onClearAllProfiles()
                }
              }}
              style={{ width: '100%', justifyContent: 'center', color: 'var(--danger)' }}
            >
              ⚠️ Remove all profiles & sessions
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={onAdminLogout}
              style={{ width: '100%', justifyContent: 'center', color: 'var(--danger)' }}
            >
              🚪 Sign out admin
            </button>
          </div>
          <p className="settings-hint" style={{ marginTop: '10px' }}>
            {modKey()}, opens settings anytime · All credentials stay secure on local machine.
          </p>
        </div>
      </div>
    </>
  )
}
