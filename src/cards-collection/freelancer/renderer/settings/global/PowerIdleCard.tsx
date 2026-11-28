import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function PowerIdleCard({ c }: { c: SettingsCtx }): React.JSX.Element {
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
              🔒 Power &amp; Idle Security
            </h4>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
              Automatic inactivity locking and background resource preservation
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'var(--accent-soft)',
              color: 'var(--accent-text)',
              border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)'
            }}
          >
            Background &amp; Idle
          </span>
        </div>
  
        <label className="settings-row">
          <span>Lock after idle (minutes)</span>
          <input
            type="number"
            min={1}
            max={240}
            value={settings.idleLockMinutes}
            onChange={(e) => onChangeSettings({ idleLockMinutes: Number(e.target.value) || 15 })}
          />
        </label>
  
        <label className="settings-row">
          <span>Sleep inactive embeds (minutes, 0=off)</span>
          <input
            type="number"
            min={0}
            max={240}
            value={settings.idleSleepMinutes}
            onChange={(e) => onChangeSettings({ idleSleepMinutes: Number(e.target.value) || 0 })}
          />
        </label>
      </div>
  )
}
