import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function WorkspaceViewCard({ c }: { c: SettingsCtx }): React.JSX.Element {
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
              🗂️ Workspace &amp; Project Cards View
            </h4>
            <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
              Layout and progress monitoring within main project views
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'rgba(56, 189, 248, 0.15)',
              color: '#bae6fd',
              border: '1px solid rgba(56, 189, 248, 0.3)'
            }}
          >
            Main View &amp; Cards
          </span>
        </div>
  
        <label className="settings-row">
          <span>
            Split view enabled
            <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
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
            <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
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
