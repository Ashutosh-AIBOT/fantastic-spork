import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function WorkspaceViewCard({ c }: { c: SettingsCtx }): React.JSX.Element {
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
              🗂️ Workspace &amp; Project Cards View
            </h4>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
              Layout and progress monitoring within main project views
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'color-mix(in srgb, var(--info) 15%, transparent)',
              color: 'var(--info)',
              border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)'
            }}
          >
            Main View &amp; Cards
          </span>
        </div>
  
        <label className="settings-row">
          <span>
            Split view enabled
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Side-by-side workspace split viewing
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.splitViewEnabled}
            onChange={(e) => onChangeSettings({ splitViewEnabled: e.target.checked })}
          />
        </label>
  
        <label className="settings-row">
          <span>
            Show scraping progress line in cards
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Displays real-time channel &amp; message reader progress above embedded workspace views
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.showScrapeProgressLine ?? true}
            onChange={(e) => onChangeSettings({ showScrapeProgressLine: e.target.checked })}
          />
        </label>
  
        {/* Split view and progress line */}
      </div>
  )
}
