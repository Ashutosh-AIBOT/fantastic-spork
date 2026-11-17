import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function NotificationsCard({ c }: { c: SettingsCtx }): React.JSX.Element {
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
              🔔 Desktop Notifications &amp; Alerts
            </h4>
            <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
              System banners and audio chimes for unread messages
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'rgba(251, 191, 36, 0.15)',
              color: '#fde68a',
              border: '1px solid rgba(251, 191, 36, 0.3)'
            }}
          >
            System Alerts
          </span>
        </div>
  
        <label className="settings-row">
          <span>Desktop notifications</span>
          <input
            type="checkbox"
            checked={settings.notificationsEnabled}
            onChange={(e) => onChangeSettings({ notificationsEnabled: e.target.checked })}
          />
        </label>
  
        <label className="settings-row">
          <span>Notification sound (beep on new unread)</span>
          <input
            type="checkbox"
            checked={settings.notificationSound}
            onChange={(e) => onChangeSettings({ notificationSound: e.target.checked })}
          />
        </label>
  
        <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: '2px' }}>
          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              void window.api.app.testNotification().then((r) => {
                window.alert(r.message)
              })
            }}
            style={{ fontSize: '12px', padding: '6px 12px' }}
          >
            🔔 Send test notification
          </button>
        </div>
      </div>
  )
}
