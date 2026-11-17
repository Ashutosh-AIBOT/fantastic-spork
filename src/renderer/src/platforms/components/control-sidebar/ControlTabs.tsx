// Tab strip: Channels (with count), Schedules & Scrape, Audit Logs.
import React from 'react'
import type { ControlTab } from './types'

interface Props {
  activeTab: ControlTab
  setActiveTab: (tab: ControlTab) => void
  channelCount: number
}

const tabStyle = (active: boolean): React.CSSProperties => ({
  padding: '8px 10px',
  fontSize: 11,
  fontWeight: active ? 650 : 500,
  color: active ? '#58a6ff' : '#8b949e',
  borderBottom: active ? '2px solid #58a6ff' : '2px solid transparent',
  background: 'transparent',
  borderTop: 'none',
  borderLeft: 'none',
  borderRight: 'none',
  cursor: 'pointer'
})

export const ControlTabs: React.FC<Props> = ({ activeTab, setActiveTab, channelCount }) => (
  <div
    style={{
      display: 'flex',
      borderBottom: '1px solid #282e39',
      background: '#141720',
      padding: '0 8px'
    }}
    role="tablist"
  >
    <button
      type="button"
      role="tab"
      aria-selected={activeTab === 'channels'}
      onClick={() => setActiveTab('channels')}
      style={{ ...tabStyle(activeTab === 'channels'), display: 'flex', alignItems: 'center', gap: 5 }}
    >
      <span>Channels</span>
      <span style={{ fontSize: 10, background: 'rgba(255,255,255,0.08)', padding: '1px 5px', borderRadius: 8 }}>
        {channelCount}
      </span>
    </button>

    <button
      type="button"
      role="tab"
      aria-selected={activeTab === 'schedules'}
      onClick={() => setActiveTab('schedules')}
      style={tabStyle(activeTab === 'schedules')}
    >
      Schedules & Scrape
    </button>

    <button
      type="button"
      role="tab"
      aria-selected={activeTab === 'logs'}
      onClick={() => setActiveTab('logs')}
      style={tabStyle(activeTab === 'logs')}
    >
      Audit Logs
    </button>
  </div>
)
