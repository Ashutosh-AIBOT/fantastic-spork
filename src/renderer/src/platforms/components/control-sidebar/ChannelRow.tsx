// One channel row: kind badge, name and the four stacked switches (Dash, Read, Write, Auto).
import React from 'react'
import type { ProjectSourceChannel } from '../../../../../shared/dashboard-contract'
import { kindBadge } from './channel-badge'
import type { ControlState } from './types'

const labelStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 3,
  cursor: 'pointer'
}

export const ChannelRow: React.FC<{ c: ProjectSourceChannel; s: ControlState }> = ({ c, s }) => {
  const badge = kindBadge(c)
  const switches = [
    { title: 'Show in cosmic dashboard', text: '👁️ Dash', on: s.selectedDashboard, set: s.setSelectedDashboard },
    { title: 'Allow AI agent to read messages', text: '📖 Read', on: s.selectedAgentRead, set: s.setSelectedAgentRead },
    { title: 'Allow AI agent to write messages', text: '✏️ Write', on: s.selectedAgentWrite, set: s.setSelectedAgentWrite },
    { title: 'Auto-reply to mentions in this channel', text: '🤖 Auto', on: s.selectedAutoReply, set: s.setSelectedAutoReply }
  ]

  return (
    <div
      style={{
        padding: '8px 10px',
        borderBottom: '1px solid #21262d',
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span
            style={{
              fontSize: 9,
              fontWeight: 600,
              color: badge.color,
              background: 'rgba(255,255,255,0.06)',
              padding: '1px 5px',
              borderRadius: 4
            }}
          >
            {badge.label}
          </span>
          <span style={{ fontWeight: 600, color: '#f0f6fc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.name}>
            {c.name.startsWith('#') ? c.name : `#${c.name}`}
          </span>
        </div>
      </div>

      {/* 4-tier Stacked Checkboxes */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, fontSize: 10, color: '#c9d1d9' }}>
        {switches.map((sw) => (
          <label key={sw.title} style={labelStyle} title={sw.title}>
            <input
              type="checkbox"
              checked={sw.on.has(c.id)}
              onChange={(e) => {
                const checked = e.target.checked
                sw.set((prev) => {
                  const next = new Set(prev)
                  if (checked) next.add(c.id)
                  else next.delete(c.id)
                  return next
                })
              }}
            />
            <span>{sw.text}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
