import { ChannelGroup } from './ChannelGroup'
import React from 'react'

import type { WorkspaceControlModalCtx } from './useControlModal'

export function ChannelsTab({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { selectedDashboard, selectedAgentRead, selectedAgentWrite, selectedAutoReply, channelSearch, setChannelSearch, channelsLoading, savingChannels, channelsError, grouped, clearAllPermissions, selectAllDashboard, selectAllAgentRead, selectAllAgentWrite, selectAllAutoReply, handleSaveChannels } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
              Stacked Channel Matrix &amp; Permissions
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#94a3b8' }}>
              Configure independent permissions for Dashboard Analytics, Agent Read Context, and Agent Write Dispatch. Unchecked channels remain inactive by default.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn ghost btn-sm"
              onClick={clearAllPermissions}
              disabled={selectedDashboard.size === 0 && selectedAgentRead.size === 0 && selectedAgentWrite.size === 0 && selectedAutoReply.size === 0}
              style={{ fontSize: 12, padding: '5px 10px' }}
            >
              Clear all
            </button>
            <button
              type="button"
              className="btn ghost btn-sm"
              onClick={selectAllDashboard}
              style={{ fontSize: 11, padding: '5px 10px', color: '#818cf8', borderColor: 'rgba(129, 140, 248, 0.3)' }}
            >
              All to Dashboard
            </button>
            <button
              type="button"
              className="btn ghost btn-sm"
              onClick={selectAllAgentRead}
              style={{ fontSize: 11, padding: '5px 10px', color: '#34d399', borderColor: 'rgba(52, 211, 153, 0.3)' }}
            >
              All to Agent Read
            </button>
            <button
              type="button"
              className="btn ghost btn-sm"
              onClick={selectAllAgentWrite}
              style={{ fontSize: 11, padding: '5px 10px', color: '#fbbf24', borderColor: 'rgba(251, 191, 36, 0.3)' }}
            >
              All to Agent Write
            </button>
            <button
              type="button"
              className="btn ghost btn-sm"
              onClick={selectAllAutoReply}
              style={{ fontSize: 11, padding: '5px 10px', color: '#67e8f9', borderColor: 'rgba(6, 182, 212, 0.3)' }}
            >
              All to Auto-Reply
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void handleSaveChannels()}
              disabled={savingChannels || channelsLoading}
              style={{ fontSize: 12, fontWeight: 650, padding: '6px 16px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 6 }}
            >
              {savingChannels
                ? 'Saving…'
                : `Save Permissions (${selectedDashboard.size} Dash · ${selectedAgentRead.size} Read · ${selectedAgentWrite.size} Write · ${selectedAutoReply.size} Auto-Reply)`}
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: 8, padding: '6px 12px' }}>
          <span style={{ fontSize: 13, color: '#94a3b8' }}>🔍</span>
          <input
            type="text"
            value={channelSearch}
            onChange={(e) => setChannelSearch(e.target.value)}
            placeholder="Search channels or DMs…"
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: '#f8fafc',
              fontSize: 13,
              outline: 'none'
            }}
          />
          {channelSearch && (
            <button
              type="button"
              onClick={() => setChannelSearch('')}
              style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 12 }}
            >
              ✕
            </button>
          )}
        </div>

        {channelsLoading ? (
          <div style={{ padding: '36px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            ⏳ Reading workspace channel list from Slack session…
          </div>
        ) : (
          <>
            {channelsError && (
              <div style={{ padding: '8px 14px', borderRadius: 8, background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', fontSize: 12 }}>
                {channelsError}
              </div>
            )}
            <ChannelGroup c={c} label="Public Channels" items={grouped.publicChannels} emptyMessage="No public channels found." />
            <ChannelGroup c={c} label="Private Channels" items={grouped.privateChannels} emptyMessage="No private channels found." />
            <ChannelGroup c={c} label="Direct Messages (DMs)" items={grouped.dms} emptyMessage="No direct messages found." />
          </>
        )}
      </div>
    </>
  )
}
