import React from 'react'
import type { SettingsCtx } from './use-settings-state'
import { LeftRailCard } from './LeftRailCard'
import { DialogsCard } from './DialogsCard'
import { BottomButtonsCard } from './BottomButtonsCard'

export function SidebarTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header>
          <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--text)' }}>
            Sidebar &amp; Navigation
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            Customize which sections, looks, and buttons appear in the sidebar navigation rail.
          </p>
        </header>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <LeftRailCard c={c} />

          <DialogsCard c={c} />

          <BottomButtonsCard c={c} />
        </div>
      </div>
    </>
  )
}
