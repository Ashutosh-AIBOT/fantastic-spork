import React from 'react'
import type { SettingsCtx } from './use-settings-state'
import { AppearanceCard } from './AppearanceCard'
import { WorkspaceViewCard } from './WorkspaceViewCard'
import { ScrapingCard } from './ScrapingCard'
import { NotificationsCard } from './NotificationsCard'
import { PowerIdleCard } from './PowerIdleCard'

export function GeneralTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#f8fafc' }}>
            Preferences &amp; Appearance
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#94a3b8' }}>
            Configure visual appearance, notifications, workspace layout, and system idle behaviors.
          </p>
        </header>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AppearanceCard c={c} />

          <WorkspaceViewCard c={c} />

          <ScrapingCard c={c} />

          <NotificationsCard c={c} />

          <PowerIdleCard c={c} />
        </div>
      </div>
    </>
  )
}
