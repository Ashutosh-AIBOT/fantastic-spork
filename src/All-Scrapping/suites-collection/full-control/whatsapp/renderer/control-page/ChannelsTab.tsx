// Chats tab of the WhatsApp control page: heading, Clear/Select all/Save, search, error line, loading and empty states, and the groups.
import React from 'react'
import type { WhatsAppControlCtx } from './useControlModal'
import { ChatGroup } from './ChatGroup'

export function ChannelsTab({ c }: { c: WhatsAppControlCtx }): React.JSX.Element {
  const { channelSearch, setChannelSearch, channelsLoading, savingChannels, channelsError, filteredChannels, grouped, clearAllPermissions, selectAllDashboard, handleSaveChannels } = c
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
            WhatsApp Permissions &amp; Chat Matrix
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
            Configure permissions for Dashboard Analytics, Agent Read Context, and Agent Write Dispatch across WhatsApp chats &amp; contacts.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            className="btn ghost btn-sm"
            onClick={clearAllPermissions}
            style={{ fontSize: 12, padding: '5px 10px' }}
          >
            Clear all
          </button>
          <button
            type="button"
            className="btn ghost btn-sm"
            onClick={selectAllDashboard}
            style={{ fontSize: 12, padding: '5px 10px' }}
          >
            Select all
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => void handleSaveChannels()}
            disabled={savingChannels}
            style={{ fontSize: 12, padding: '6px 14px', background: 'var(--success)', color: 'var(--surface-1)', fontWeight: 650, borderRadius: 6, border: 'none', cursor: 'pointer' }}
          >
            {savingChannels ? 'Saving…' : 'Save Permissions'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search WhatsApp chats or contacts…"
          value={channelSearch}
          onChange={(e) => setChannelSearch(e.target.value)}
          style={{ flex: 1, background: 'var(--surface-2)', border: '1px solid var(--border-strong)', borderRadius: 6, padding: '8px 12px', color: 'var(--text)', fontSize: 13 }}
        />
      </div>

      {channelsError && (
        <div style={{ padding: '8px 12px', background: 'color-mix(in srgb, var(--danger) 15%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 40%, transparent)', borderRadius: 6, color: 'var(--danger)', fontSize: 12 }}>
          ⚠️ {channelsError}
        </div>
      )}

      {channelsLoading ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
          Discovering WhatsApp chats &amp; contacts…
        </div>
      ) : filteredChannels.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-muted)' }}>
          <p style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', marginBottom: 6 }}>
            No active conversations found
          </p>
          <p style={{ fontSize: 12 }}>
            Only conversations with a minimum of 1 message are displayed. New conversations will appear automatically as soon as messages are received or sent.
          </p>
        </div>
      ) : (
        <>
          <ChatGroup c={c} label="Direct Chats" items={grouped.directChats} emptyMessage="No direct chats discovered." />
          <ChatGroup c={c} label="Group Chats" items={grouped.groupChats} emptyMessage="No group chats discovered." />
        </>
      )}
    </div>
  )
}
