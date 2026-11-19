// One channel group (Public, Private or DMs) of the permission matrix: header row and the channel rows.
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'
import { ChannelRow } from './ChannelRow'


import type { WorkspaceControlModalCtx } from './useControlModal'

export function ChannelGroup({ c, label, items, emptyMessage }: { c: WorkspaceControlModalCtx; label: string; items: ProjectSourceChannel[]; emptyMessage: string }): React.JSX.Element {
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
            {items.map((channel) => (
              <ChannelRow key={channel.id} c={c} channel={channel} />
            ))}
          </div>
        </div>
      </div>
    )
}
