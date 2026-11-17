import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function DialogsCard({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { settings, onChangeSettings } = c
  return (
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.4)',
          padding: '18px 20px',
          borderRadius: '10px',
          border: '1px solid rgba(255, 255, 255, 0.07)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '14px', color: '#e2e8f0', fontWeight: 600 }}>
              🪟 Modals &amp; Creation Dialogs
            </h4>
            <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
              Options shown inside popup creation dialogs for projects and profiles
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'rgba(234, 179, 8, 0.15)',
              color: '#fef08a',
              border: '1px solid rgba(234, 179, 8, 0.3)'
            }}
          >
            Popups &amp; Dialogs
          </span>
        </div>
  
        <label className="settings-row">
          <span>
            Show &quot;Linked Accounts &amp; Workspaces&quot; in New Project Modal
            <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
              Display the &quot;+ Add Accounts&quot; linking section when creating a new project card
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.showNewProjectLinkedAccounts ?? false}
            onChange={(e) =>
              onChangeSettings({ showNewProjectLinkedAccounts: e.target.checked })
            }
          />
        </label>
  
        <label className="settings-row">
          <span>
            Show Account Scope Selector in Profile Modal
            <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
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
