// One chat row of the Teams control page: name cell and the four permission checkboxes.
import React from 'react'
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'
import type { TeamsControlCtx } from './useControlModal'

export function ChatRow({ c, channel }: { c: TeamsControlCtx; channel: ProjectSourceChannel }): React.JSX.Element {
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
        borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
        alignItems: 'center',
        background: isDash || isRead || isWrite || isAutoReply ? 'rgba(99, 102, 241, 0.04)' : 'transparent'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 13, color: channel.isDm ? '#38bdf8' : '#818cf8' }}>
          {channel.isDm ? '💬' : '👥'}
        </span>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc' }}>
          {channel.name}
        </span>
      </div>

      {/* Dashboard Scrape */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <input
          type="checkbox"
          checked={isDash}
          onChange={() => toggleDashboard(channel.id)}
          style={{ cursor: 'pointer', accentColor: '#6366f1' }}
        />
      </div>

      {/* Agent Read */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <input
          type="checkbox"
          checked={isRead}
          onChange={() => toggleAgentRead(channel.id)}
          style={{ cursor: 'pointer', accentColor: '#10b981' }}
        />
      </div>

      {/* Agent Write */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <input
          type="checkbox"
          checked={isWrite}
          onChange={() => toggleAgentWrite(channel.id)}
          style={{ cursor: 'pointer', accentColor: '#f59e0b' }}
        />
      </div>

      {/* Auto-Reply */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <input
          type="checkbox"
          checked={isAutoReply}
          onChange={() => toggleAutoReply(channel.id)}
          style={{ cursor: 'pointer', accentColor: '#06b6d4' }}
        />
      </div>
    </div>
  )
}
