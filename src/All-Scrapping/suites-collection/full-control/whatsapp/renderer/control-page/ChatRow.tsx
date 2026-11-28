// One chat row of the WhatsApp control page: name cell and the four permission checkboxes.
import React from 'react'
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'
import type { WhatsAppControlCtx } from './useControlModal'

export function ChatRow({ c, channel }: { c: WhatsAppControlCtx; channel: ProjectSourceChannel }): React.JSX.Element {
  const { selectedDashboard, selectedAgentRead, selectedAgentWrite, selectedAutoReply, toggleDashboard, toggleAgentRead, toggleAgentWrite, toggleAutoReply } = c
  const isDash = selectedDashboard.has(channel.id)
  const isRead = selectedAgentRead.has(channel.id)
  const isWrite = selectedAgentWrite.has(channel.id)
  const isAutoReply = selectedAutoReply.has(channel.id)
  return (
    <div
      key={channel.id}
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(220px, 1fr) 125px 125px 125px 125px',
        padding: '10px 16px',
        borderBottom: '1px solid var(--surface-2)',
        alignItems: 'center',
        background: isDash || isRead || isWrite || isAutoReply ? 'rgba(37, 211, 102, 0.05)' : 'transparent'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 13, color: '#25d366' }}>
          {channel.kind === 'group-dm' ? '👥' : '💬'}
        </span>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
          {channel.name}
        </span>
      </div>

      {/* Dashboard Scrape */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <input
          type="checkbox"
          checked={isDash}
          onChange={() => toggleDashboard(channel.id)}
          style={{ cursor: 'pointer', accentColor: '#25d366' }}
        />
      </div>

      {/* Agent Read */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <input
          type="checkbox"
          checked={isRead}
          onChange={() => toggleAgentRead(channel.id)}
          style={{ cursor: 'pointer', accentColor: 'var(--success)' }}
        />
      </div>

      {/* Agent Write */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <input
          type="checkbox"
          checked={isWrite}
          onChange={() => toggleAgentWrite(channel.id)}
          style={{ cursor: 'pointer', accentColor: 'var(--warning)' }}
        />
      </div>

      {/* Auto-Reply */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <input
          type="checkbox"
          checked={isAutoReply}
          onChange={() => toggleAutoReply(channel.id)}
          style={{ cursor: 'pointer', accentColor: 'var(--info)' }}
        />
      </div>
    </div>
  )
}
