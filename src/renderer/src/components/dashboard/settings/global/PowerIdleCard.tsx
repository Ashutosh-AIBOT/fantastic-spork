import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function PowerIdleCard({ c }: { c: SettingsCtx }): React.JSX.Element {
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
              🔒 Power &amp; Idle Security
            </h4>
            <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
              Automatic inactivity locking and background resource preservation
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'rgba(168, 85, 247, 0.15)',
              color: '#e9d5ff',
              border: '1px solid rgba(168, 85, 247, 0.3)'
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
