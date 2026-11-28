// The three tab buttons of the WhatsApp control page nav (channels, schedules, logs) with their counters.
import React from 'react'
import type { WhatsAppControlCtx } from './useControlModal'

export function NavTabs({ c }: { c: WhatsAppControlCtx }): React.JSX.Element {
  const { activeTab, setActiveTab, selectedDashboard, scheduleEnabled, intervalMinutes } = c
  return (
    <>
      <button
        type="button"
        data-testid="tab-channels"
        onClick={() => setActiveTab('channels')}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderRadius: 8,
          background: activeTab === 'channels' ? 'color-mix(in srgb, var(--success) 14%, transparent)' : 'transparent',
          color: activeTab === 'channels' ? 'var(--success)' : 'var(--text-secondary)',
          border: activeTab === 'channels' ? '1px solid color-mix(in srgb, var(--success) 40%, transparent)' : '1px solid transparent',
          cursor: 'pointer',
          fontSize: 13,
          fontWeight: 600,
          textAlign: 'left'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 16 }}>📋</span>
          <span>Chats &amp; Contacts</span>
        </div>
        <span style={{ fontSize: 10, color: 'var(--success)', background: 'color-mix(in srgb, var(--success) 14%, transparent)', padding: '2px 6px', borderRadius: 4 }}>
          {selectedDashboard.size} Dash
        </span>
      </button>

      <button
        type="button"
        data-testid="tab-schedules"
        onClick={() => setActiveTab('schedules')}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderRadius: 8,
          background: activeTab === 'schedules' ? 'color-mix(in srgb, var(--success) 14%, transparent)' : 'transparent',
          color: activeTab === 'schedules' ? 'var(--success)' : 'var(--text-secondary)',
          border: activeTab === 'schedules' ? '1px solid color-mix(in srgb, var(--success) 40%, transparent)' : '1px solid transparent',
          cursor: 'pointer',
          fontSize: 13,
          fontWeight: 600,
          textAlign: 'left'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 16 }}>⏱️</span>
          <span>Schedules &amp; Trigger</span>
        </div>
        <span style={{ fontSize: 11, color: scheduleEnabled ? 'var(--success)' : 'var(--text-muted)', background: 'var(--border)', padding: '2px 6px', borderRadius: 4 }}>
          {scheduleEnabled ? `${intervalMinutes}m` : 'Paused'}
        </span>
      </button>

      <button
        type="button"
        data-testid="tab-logs"
        onClick={() => setActiveTab('logs')}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderRadius: 8,
          background: activeTab === 'logs' ? 'color-mix(in srgb, var(--success) 14%, transparent)' : 'transparent',
          color: activeTab === 'logs' ? 'var(--success)' : 'var(--text-secondary)',
          border: activeTab === 'logs' ? '1px solid color-mix(in srgb, var(--success) 40%, transparent)' : '1px solid transparent',
          cursor: 'pointer',
          fontSize: 13,
          fontWeight: 600,
          textAlign: 'left'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 16 }}>🕷️</span>
          <span>Scrape Logs</span>
        </div>
      </button>
    </>
  )
}
