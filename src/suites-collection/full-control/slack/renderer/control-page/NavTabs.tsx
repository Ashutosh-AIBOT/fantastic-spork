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
            background: activeTab === 'channels' ? 'rgba(99, 102, 241, 0.18)' : 'transparent',
            color: activeTab === 'channels' ? '#a5b4fc' : '#cbd5e1',
            border: activeTab === 'channels' ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid transparent',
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
          <span style={{ fontSize: 10, color: '#4ade80', background: 'rgba(74, 222, 128, 0.12)', padding: '2px 6px', borderRadius: 4 }}>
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
            background: activeTab === 'schedules' ? 'rgba(99, 102, 241, 0.18)' : 'transparent',
            color: activeTab === 'schedules' ? '#a5b4fc' : '#cbd5e1',
            border: activeTab === 'schedules' ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid transparent',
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
          <span style={{ fontSize: 11, color: scheduleEnabled ? '#4ade80' : '#94a3b8', background: 'rgba(255, 255, 255, 0.06)', padding: '2px 6px', borderRadius: 4 }}>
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
            background: activeTab === 'logs' ? 'rgba(99, 102, 241, 0.18)' : 'transparent',
            color: activeTab === 'logs' ? '#a5b4fc' : '#cbd5e1',
            border: activeTab === 'logs' ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid transparent',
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
