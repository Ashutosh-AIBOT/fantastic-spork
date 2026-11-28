// One group of chats (label, column header, rows) of the WhatsApp control page, or its empty message.
import React from 'react'
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'
import type { WhatsAppControlCtx } from './useControlModal'
import { ChatRow } from './ChatRow'

export function ChatGroup({ c, label, items, emptyMessage }: { c: WhatsAppControlCtx; label: string; items: ProjectSourceChannel[]; emptyMessage: string }): React.JSX.Element {
  if (items.length === 0) {
    return (
      <div style={{ marginTop: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
          {label} (0)
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic', padding: '6px 0' }}>
          {emptyMessage}
        </div>
      </div>
    )
  }

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>{label} ({items.length})</span>
      </div>

      <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--surface-2)' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(220px, 1fr) 125px 125px 125px 125px',
            padding: '8px 16px',
            background: 'var(--surface-2)',
            borderBottom: '1px solid var(--border)',
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--text-muted)',
            letterSpacing: '0.04em'
          }}
        >
          <div>Chat / Contact</div>
          <div style={{ textAlign: 'center' }}>📊 Dashboard Scrape</div>
          <div style={{ textAlign: 'center' }}>🤖 Agent Read</div>
          <div style={{ textAlign: 'center' }}>✍️ Agent Write</div>
          <div style={{ textAlign: 'center' }} title="Real-time automated reply in direct chats and groups">
            ⚡ Auto-Reply
          </div>
        </div>

        <div style={{ maxHeight: 300, overflowY: 'auto' }}>
          {items.map((channel) => (
            <ChatRow key={channel.id} c={c} channel={channel} />
          ))}
        </div>
      </div>
    </div>
  )
}
