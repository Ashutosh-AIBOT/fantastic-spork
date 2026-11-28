// Left nav of the WhatsApp control page: tab buttons, engine switch and the session partition card.
import React from 'react'
import type { WhatsAppControlCtx } from './useControlModal'
import { NavTabs } from './NavTabs'
import { EngineSwitch } from './EngineSwitch'

export function ControlNav({ c }: { c: WhatsAppControlCtx }): React.JSX.Element {
  const { source } = c
  return (
    <aside
      style={{
        width: 270,
        borderRight: '1px solid var(--border)',
        background: 'var(--surface-1)',
        padding: '18px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        overflowY: 'auto'
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 8px 4px' }}>
        Control Options
      </div>
      <NavTabs c={c} />

      <EngineSwitch c={c} />

      {/* Partition Card */}
      <div style={{ marginTop: 'auto', padding: '10px 12px', borderRadius: 8, background: 'var(--surface-2)', border: '1px solid var(--border)', fontSize: 11, color: 'var(--text-muted)' }}>
        <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>Session Partition</div>
        <div style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--success)', wordBreak: 'break-all' }}>
          persist:profile-{source.profileId || 'default'}-whatsapp
        </div>
      </div>
    </aside>
  )
}
