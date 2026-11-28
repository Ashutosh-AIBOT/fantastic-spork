import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function DialogsCard({ c }: { c: SettingsCtx }): React.JSX.Element {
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
              🪟 Modals &amp; Creation Dialogs
            </h4>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
              Options shown inside popup creation dialogs for projects and profiles
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'color-mix(in srgb, var(--warning) 15%, transparent)',
              color: 'var(--warning)',
              border: '1px solid color-mix(in srgb, var(--warning) 30%, transparent)'
            }}
          >
            Popups &amp; Dialogs
          </span>
        </div>
  
  
        <label className="settings-row">
          <span>
            Show Account Scope Selector in Profile Modal
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Display Both / Global / Individual scope chips in the Add Profile dialog (defaults to Both when off)
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.showProfileScopeSelector ?? false}
            onChange={(e) =>
              onChangeSettings({ showProfileScopeSelector: e.target.checked })
            }
          />
        </label>
      </div>
  )
}
