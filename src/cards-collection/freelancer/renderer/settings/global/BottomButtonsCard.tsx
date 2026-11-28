import React from 'react'
import type { SettingsCtx } from './use-settings-state'

/** Profile (avatar) menu setting. The menu's action buttons (new card, new profile, Observer, Profiles, Settings) are permanent. */
export function BottomButtonsCard({ c }: { c: SettingsCtx }): React.JSX.Element {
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
      <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>⚡ Profile Menu</h4>
      <div className="settings-row">
        <span>
          📁 Show Project Cards in Profile Menu
          <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
            Display the Freelancer Cards section inside the &apos;A&apos; Avatar Profile Menu
          </span>
        </span>
        <input
          type="checkbox"
          checked={settings.showProjectCardsInProfileMenu ?? true}
          onChange={(e) => onChangeSettings({ showProjectCardsInProfileMenu: e.target.checked })}
        />
      </div>
    </div>
  )
}
