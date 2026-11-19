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
        borderRight: '1px solid rgba(255, 255, 255, 0.08)',
        background: 'rgba(15, 23, 42, 0.5)',
        padding: '18px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        overflowY: 'auto'
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 8px 4px' }}>
        Control Options
      </div>
      <NavTabs c={c} />

      <EngineSwitch c={c} />

      {/* Partition Card */}
      <div style={{ marginTop: 'auto', padding: '10px 12px', borderRadius: 8, background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.06)', fontSize: 11, color: '#94a3b8' }}>
        <div style={{ fontWeight: 600, color: '#cbd5e1', marginBottom: 4 }}>Session Partition</div>
        <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#25d366', wordBreak: 'break-all' }}>
          persist:profile-{source.profileId || 'default'}-whatsapp
        </div>
      </div>
    </aside>
  )
}
