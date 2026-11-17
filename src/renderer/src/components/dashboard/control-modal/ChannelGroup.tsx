import type { ProjectSourceChannel } from '../../../../../shared/dashboard-contract'
import { kindLabel } from './helpers'


import type { WorkspaceControlModalCtx } from './useControlModal'

export function ChannelGroup({ c, label, items, emptyMessage }: { c: WorkspaceControlModalCtx; label: string; items: ProjectSourceChannel[]; emptyMessage: string }): React.JSX.Element {
  const { selectedDashboard, selectedAgentRead, selectedAgentWrite, selectedAutoReply, toggleDashboard, toggleAgentRead, toggleAgentWrite, toggleAutoReply } = c
    if (items.length === 0) {
      return (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
            {label} (0)
          </div>
          <div style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic', padding: '6px 0' }}>
            {emptyMessage}
          </div>
        </div>
      )
    }

    return (
      <div style={{ marginTop: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>{label} ({items.length})</span>
        </div>

        <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.08)', background: 'rgba(255, 255, 255, 0.02)' }}>
          {/* Stacked Matrix Table Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(220px, 1fr) 125px 125px 125px 125px',
              padding: '8px 16px',
              background: 'rgba(255, 255, 255, 0.04)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              fontSize: 11,
              fontWeight: 700,
              color: '#94a3b8',
              letterSpacing: '0.04em'
            }}
          >
            <div>Channel / Person</div>
            <div style={{ textAlign: 'center' }}>📊 Dashboard Scrape</div>
            <div style={{ textAlign: 'center' }}>🤖 Agent Read</div>
            <div style={{ textAlign: 'center' }}>✍️ Agent Write</div>
            <div style={{ textAlign: 'center' }} title="Real-time automated reply in 1-on-1 DMs and when mentioned in channels">
              ⚡ Auto-Reply
            </div>
          </div>

          <div style={{ maxHeight: 300, overflowY: 'auto' }}>
            {items.map((channel) => {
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
                    alignItems: 'center',
                    padding: '8px 16px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                    background:
                      isDash || isRead || isWrite || isAutoReply
                        ? 'rgba(99, 102, 241, 0.05)'
                        : 'transparent',
                    transition: 'background 0.12s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, paddingRight: 12 }}>
                    <span style={{ fontSize: 14, color: channel.isDm ? '#38bdf8' : channel.isPrivate ? '#f59e0b' : '#a855f7' }}>
                      {channel.isDm ? '👤' : channel.isPrivate ? '🔒' : '#'}
                    </span>
                    <div style={{ minWidth: 0, overflow: 'hidden' }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: '#f8fafc',
                          textOverflow: 'ellipsis',
                          overflow: 'hidden',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {channel.name}
                      </div>
                      {channel.topic && (
                        <div
                          style={{
                            fontSize: 11,
                            color: '#64748b',
                            textOverflow: 'ellipsis',
                            overflow: 'hidden',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {channel.topic}
                        </div>
                      )}
                    </div>
                    <span
                      style={{
                        fontSize: 10,
                        color: '#94a3b8',
                        background: 'rgba(255, 255, 255, 0.06)',
                        padding: '2px 6px',
                        borderRadius: 4,
                        marginLeft: 'auto',
                        flexShrink: 0
                      }}
                    >
                      {kindLabel(channel)}
                    </span>
                  </div>

                  {/* Dashboard Scrape Toggle */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer',
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: isDash ? 'rgba(99, 102, 241, 0.18)' : 'rgba(255, 255, 255, 0.03)',
                        border: isDash ? '1px solid rgba(99, 102, 241, 0.5)' : '1px solid rgba(255, 255, 255, 0.08)',
                        transition: 'all 0.12s ease'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isDash}
                        onChange={() => toggleDashboard(channel.id)}
                        style={{ cursor: 'pointer', accentColor: '#6366f1' }}
                      />
                      <span style={{ fontSize: 11, fontWeight: 600, color: isDash ? '#a5b4fc' : '#64748b' }}>
                        {isDash ? 'Enabled' : 'Off'}
                      </span>
                    </label>
                  </div>

                  {/* Agent Read Toggle */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer',
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: isRead ? 'rgba(16, 185, 129, 0.18)' : 'rgba(255, 255, 255, 0.03)',
                        border: isRead ? '1px solid rgba(16, 185, 129, 0.5)' : '1px solid rgba(255, 255, 255, 0.08)',
                        transition: 'all 0.12s ease'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isRead}
                        onChange={() => toggleAgentRead(channel.id)}
                        style={{ cursor: 'pointer', accentColor: '#10b981' }}
                      />
                      <span style={{ fontSize: 11, fontWeight: 600, color: isRead ? '#6ee7b7' : '#64748b' }}>
                        {isRead ? 'Read' : 'Off'}
                      </span>
                    </label>
                  </div>

                  {/* Agent Write Toggle */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer',
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: isWrite ? 'rgba(245, 158, 11, 0.18)' : 'rgba(255, 255, 255, 0.03)',
                        border: isWrite ? '1px solid rgba(245, 158, 11, 0.5)' : '1px solid rgba(255, 255, 255, 0.08)',
                        transition: 'all 0.12s ease'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isWrite}
                        onChange={() => toggleAgentWrite(channel.id)}
                        style={{ cursor: 'pointer', accentColor: '#f59e0b' }}
                      />
                      <span style={{ fontSize: 11, fontWeight: 600, color: isWrite ? '#fcd34d' : '#64748b' }}>
                        {isWrite ? 'Write' : 'Off'}
                      </span>
                    </label>
                  </div>

                  {/* Real-Time Auto-Reply Toggle */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <label
                      title="Real-time automated reply in 1-on-1 DMs and when mentioned in channels"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer',
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: isAutoReply ? 'rgba(6, 182, 212, 0.18)' : 'rgba(255, 255, 255, 0.03)',
                        border: isAutoReply ? '1px solid rgba(6, 182, 212, 0.5)' : '1px solid rgba(255, 255, 255, 0.08)',
                        transition: 'all 0.12s ease'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isAutoReply}
                        onChange={() => toggleAutoReply(channel.id)}
                        style={{ cursor: 'pointer', accentColor: '#06b6d4' }}
                      />
                      <span style={{ fontSize: 11, fontWeight: 600, color: isAutoReply ? '#67e8f9' : '#64748b' }}>
                        {isAutoReply ? 'Auto' : 'Off'}
                      </span>
                    </label>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
}
