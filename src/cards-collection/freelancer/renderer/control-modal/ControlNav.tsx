import type { WorkspaceControlModalCtx } from './useControlModal'

export function ControlNav({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element | null {
  const { activeTab, setActiveTab, selectedDashboard, selectedAgentRead, selectedAgentWrite, selectedAutoReply, scheduleEnabled, intervalMinutes, engineMode, handleUpdateEngineMode } = c
  return (
    <>
      <aside
        style={{
          width: 260,
          borderRight: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(15, 23, 42, 0.5)',
          padding: '18px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          overflowY: 'auto'
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 8px 4px' }}>
          Control Options
        </div>
      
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
      
        {/* Active Engine Switch */}
        <div
          style={{
            marginTop: 14,
            paddingTop: 14,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)'
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: '#64748b',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              padding: '0 8px 8px'
            }}
          >
            Active Ingestion Engine
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '0 4px' }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 6,
                background:
                  engineMode === 'direct_api'
                    ? 'rgba(16, 185, 129, 0.15)'
                    : 'rgba(255,255,255,0.02)',
                border:
                  engineMode === 'direct_api'
                    ? '1px solid rgba(16, 185, 129, 0.4)'
                    : '1px solid rgba(255,255,255,0.06)',
                cursor: 'pointer'
              }}
            >
              <input
                type="radio"
                name="workspaceEngineMode"
                value="direct_api"
                checked={engineMode === 'direct_api'}
                onChange={() => void handleUpdateEngineMode('direct_api')}
                style={{ accentColor: '#10b981' }}
              />
              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: engineMode === 'direct_api' ? '#a7f3d0' : '#cbd5e1'
                  }}
                >
                  ⚡ Direct API Engine
                </div>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>
                  ~150ms · Zero missed messages
                </div>
              </div>
            </label>
      
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 6,
                background:
                  engineMode === 'browser'
                    ? 'rgba(59, 130, 246, 0.15)'
                    : 'rgba(255,255,255,0.02)',
                border:
                  engineMode === 'browser'
                    ? '1px solid rgba(59, 130, 246, 0.4)'
                    : '1px solid rgba(255,255,255,0.06)',
                cursor: 'pointer'
              }}
            >
              <input
                type="radio"
                name="workspaceEngineMode"
                value="browser"
                checked={engineMode === 'browser'}
                onChange={() => void handleUpdateEngineMode('browser')}
                style={{ accentColor: '#3b82f6' }}
              />
              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: engineMode === 'browser' ? '#bfdbfe' : '#cbd5e1'
                  }}
                >
                  🌐 Browser DOM Engine
                </div>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>
                  Headless WebContentsView
                </div>
              </div>
            </label>
          </div>
        </div>
      </aside>
    </>
  )
}
