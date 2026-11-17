// Channels tab toolbar: filter input, Scan button and the Dash/Read/Write/Auto bulk toggles.
import React from 'react'
import type { ControlActions, ControlState } from './types'

const bulkBtn: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: '#58a6ff',
  cursor: 'pointer',
  fontSize: 10
}

export const ChannelToolbar: React.FC<{ s: ControlState; a: ControlActions }> = ({ s, a }) => {
  const { filteredChannels, toggleAllVisible } = a
  const n = filteredChannels.length
  return (
    <>
      {/* Search and Discovery row */}
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <input
          type="text"
          value={s.channelSearch}
          onChange={(e) => s.setChannelSearch(e.target.value)}
          placeholder="Filter channels or DMs..."
          style={{
            flex: 1,
            background: '#0d1117',
            border: '1px solid #30363d',
            borderRadius: 6,
            padding: '5px 8px',
            color: '#e6edf3',
            fontSize: 11
          }}
        />
        <button
          type="button"
          onClick={() => void a.handleRefreshChannels()}
          disabled={s.channelsLoading}
          style={{
            background: '#21262d',
            border: '1px solid #30363d',
            borderRadius: 6,
            color: '#c9d1d9',
            padding: '5px 8px',
            fontSize: 11,
            cursor: 'pointer',
            whiteSpace: 'nowrap'
          }}
          title="Scan workspace for new channels"
        >
          {s.channelsLoading ? 'Scanning...' : 'Scan'}
        </button>
      </div>

      {/* Quick bulk action toggles */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, color: '#8b949e', padding: '2px 4px' }}>
        <span>Bulk toggle:</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" onClick={() => toggleAllVisible('dash', s.selectedDashboard.size < n)} style={bulkBtn}>
            Dash
          </button>
          <button type="button" onClick={() => toggleAllVisible('read', s.selectedAgentRead.size < n)} style={bulkBtn}>
            Read
          </button>
          <button type="button" onClick={() => toggleAllVisible('write', s.selectedAgentWrite.size < n)} style={bulkBtn}>
            Write
          </button>
          <button type="button" onClick={() => toggleAllVisible('reply', s.selectedAutoReply.size < n)} style={bulkBtn}>
            Auto
          </button>
        </div>
      </div>
    </>
  )
}
