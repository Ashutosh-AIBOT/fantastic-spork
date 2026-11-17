// Channels tab: toolbar, scrollable channel list with permission switches, Save Permissions.
import React from 'react'
import { ChannelRow } from './ChannelRow'
import { ChannelToolbar } from './ChannelToolbar'
import type { ControlActions, ControlState } from './types'

export const ChannelsTab: React.FC<{ s: ControlState; a: ControlActions }> = ({ s, a }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
    <ChannelToolbar s={s} a={a} />

    {/* Scrollable list of channels with stacked permissions */}
    <div
      style={{
        flex: '1 1 0%',
        minHeight: 0,
        overflowY: 'auto',
        border: '1px solid #282e39',
        borderRadius: 6,
        background: '#0d1117'
      }}
    >
      {a.filteredChannels.length === 0 ? (
        <div style={{ padding: 24, textAlign: 'center', color: '#8b949e', fontSize: 11 }}>
          {s.channelSearch ? 'No channels matching filter' : 'No channels discovered yet. Click Scan above.'}
        </div>
      ) : (
        a.filteredChannels.map((c) => <ChannelRow key={c.id} c={c} s={s} />)
      )}
    </div>

    {/* Save Permissions button */}
    <button
      type="button"
      onClick={() => void a.handleSaveChannels()}
      disabled={s.savingChannels || s.channelsLoading}
      style={{
        width: '100%',
        padding: '7px 12px',
        background: '#238636',
        border: '1px solid rgba(240, 246, 252, 0.1)',
        borderRadius: 6,
        color: '#fff',
        fontSize: 11,
        fontWeight: 650,
        cursor: 'pointer',
        transition: 'background 0.15s'
      }}
    >
      {s.savingChannels
        ? 'Saving Permissions...'
        : `Save Permissions (${s.selectedDashboard.size} Dash · ${s.selectedAgentRead.size} Read · ${s.selectedAgentWrite.size} Write)`}
    </button>
  </div>
)
