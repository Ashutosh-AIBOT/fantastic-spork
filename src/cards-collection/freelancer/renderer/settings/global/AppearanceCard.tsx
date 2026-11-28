import React from 'react'
import type { AppSettings } from '../../../../../shared/ipc-contract'
import type { SettingsCtx } from './use-settings-state'

export function AppearanceCard({ c }: { c: SettingsCtx }): React.JSX.Element {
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
              🎨 Application Appearance &amp; Theme
            </h4>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
              Visual styling and spacing applied across all views
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'color-mix(in srgb, var(--accent) 15%, transparent)',
              color: 'var(--accent-text)',
              border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)'
            }}
          >
            Entire App
          </span>
        </div>
  
        <label className="settings-row">
          <span>Theme</span>
          <select
            value={settings.theme}
            onChange={(e) => onChangeSettings({ theme: e.target.value as AppSettings['theme'] })}
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">System</option>
          </select>
        </label>
  
        <label className="settings-row">
          <span>Sidebar density</span>
          <select
            value={settings.sidebarDensity}
            onChange={(e) =>
              onChangeSettings({
                sidebarDensity: e.target.value as AppSettings['sidebarDensity']
              })
            }
          >
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact</option>
          </select>
        </label>
      </div>
  )
}
