// The three tab buttons of the Slack control page nav (Select Channels, Schedules & Trigger, Scrape Logs) with their live counters.
import type { WorkspaceControlModalCtx } from './useControlModal'

export function NavTabs({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { activeTab, setActiveTab, selectedDashboard, selectedAgentRead, selectedAgentWrite, selectedAutoReply, scheduleEnabled, intervalMinutes } = c
  return (
    <>
        <button
          type="button"
          onClick={() => setActiveTab('channels')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderRadius: 8,
            background: activeTab === 'channels' ? 'color-mix(in srgb, var(--accent) 18%, transparent)' : 'transparent',
            color: activeTab === 'channels' ? 'var(--accent-text)' : 'var(--text-secondary)',
            border: activeTab === 'channels' ? '1px solid color-mix(in srgb, var(--accent) 40%, transparent)' : '1px solid transparent',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            textAlign: 'left',
            transition: 'all 0.12s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 16 }}>📋</span>
            <span>Select Channels</span>
          </div>
          <span style={{ fontSize: 10, color: 'var(--success)', background: 'color-mix(in srgb, var(--success) 12%, transparent)', padding: '2px 6px', borderRadius: 4 }}>
            {selectedDashboard.size} Dash · {selectedAgentRead.size} Read · {selectedAgentWrite.size} Write · {selectedAutoReply.size} Auto-Reply
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('schedules')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderRadius: 8,
            background: activeTab === 'schedules' ? 'color-mix(in srgb, var(--accent) 18%, transparent)' : 'transparent',
            color: activeTab === 'schedules' ? 'var(--accent-text)' : 'var(--text-secondary)',
            border: activeTab === 'schedules' ? '1px solid color-mix(in srgb, var(--accent) 40%, transparent)' : '1px solid transparent',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            textAlign: 'left',
            transition: 'all 0.12s ease'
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
          onClick={() => setActiveTab('logs')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderRadius: 8,
            background: activeTab === 'logs' ? 'color-mix(in srgb, var(--accent) 18%, transparent)' : 'transparent',
            color: activeTab === 'logs' ? 'var(--accent-text)' : 'var(--text-secondary)',
            border: activeTab === 'logs' ? '1px solid color-mix(in srgb, var(--accent) 40%, transparent)' : '1px solid transparent',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            textAlign: 'left',
            transition: 'all 0.12s ease'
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
