import React from 'react'
import type { ProjectSettingsHubModalCtx } from './useProjectSettingsHubModal'
import { SCHEDULE_INTERVAL_OPTIONS, cardBoxStyle } from './parts'

export function ProjectSettingsHubModalAddPlatformPanel1({ c }: { c: ProjectSettingsHubModalCtx }): React.JSX.Element | null {
  const { project, onClose, onOpenDashboardRules, activeTab, setActiveTab, workflowStatus, setWorkflowStatus, muted, setMuted, selectedPlatform, setSelectedPlatform, scheduleEnabled, setScheduleEnabled, scheduleInterval, setScheduleInterval, engineMode, setEngineMode, allowDms, setAllowDms, hideFromDashboard, setHideFromDashboard, isSaving, availablePlatforms, handleSave, channelsList } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-settings-title"
          style={{
            width: 'min(980px, 94vw)',
            height: 'min(82vh, 680px)',
            maxHeight: 'min(82vh, 680px)',
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            color: 'var(--text)',
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            boxShadow: 'var(--shadow-lg)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <header
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 22px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface-1)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  background: 'color-mix(in srgb, var(--info) 15%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 22,
                  flexShrink: 0
                }}
              >
                ⚙️
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h2 id="project-settings-title" style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
                    {project.name}
                  </h2>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--info)', background: 'color-mix(in srgb, var(--info) 15%, transparent)', border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)', padding: '2px 8px', borderRadius: 4 }}>
                    📁 Freelancer Project Card
                  </span>
                  <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--text-muted)', background: 'var(--surface-1)', padding: '2px 6px', borderRadius: 4 }}>
                    {project.id}
                  </span>
                </div>
                <div style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                  Client: <strong style={{ color: 'var(--text-secondary)' }}>{project.clientName}</strong> · Scrape schedules, polling intervals, engine mode & channels
                </div>
              </div>
            </div>
    
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                data-testid="workflow-status-toggle"
                onClick={() => setWorkflowStatus((prev) => (prev === 'active' ? 'stopped' : 'active'))}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 20,
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: workflowStatus === 'active' ? 'color-mix(in srgb, var(--success) 15%, transparent)' : 'color-mix(in srgb, var(--danger) 15%, transparent)',
                  color: workflowStatus === 'active' ? 'var(--success)' : 'var(--danger)',
                  border: `1px solid ${workflowStatus === 'active' ? 'color-mix(in srgb, var(--success) 35%, transparent)' : 'color-mix(in srgb, var(--danger) 35%, transparent)'}`
                }}
              >
                <span>●</span>
                <span>{workflowStatus === 'active' ? 'Card Active' : 'Card Stopped'}</span>
              </button>
    
              <button
                type="button"
                data-testid="close-project-settings-btn"
                onClick={onClose}
                aria-label="Close Project Settings"
                title="Close"
                style={{
                  fontSize: 18,
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ×
              </button>
            </div>
          </header>
    
          {/* Body */}
          <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {/* Left Navigation */}
            <aside
              style={{
                width: 230,
                minWidth: 230,
                borderRight: '1px solid var(--border)',
                background: 'var(--surface-1)',
                padding: '16px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6
              }}
            >
              <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '0 8px 6px' }}>
                Card Configuration
              </div>
    
              {(
                [
                  { id: 'schedules', label: 'Schedules & Polling', icon: '⏱️', sub: 'Intervals & engine mode' },
                  { id: 'channels', label: 'Monitored Channels', icon: '💬', sub: `${channelsList.length} channels` },
                  { id: 'rules', label: 'Card Visibility & Rules', icon: '🛡️', sub: 'Dashboard overrides' }
                ] as const
              ).map((tab) => {
                const isSelected = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`project-settings-tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: isSelected ? 'color-mix(in srgb, var(--info) 18%, transparent)' : 'transparent',
                      color: isSelected ? 'var(--info)' : 'var(--text-secondary)',
                      border: isSelected ? '1px solid color-mix(in srgb, var(--info) 35%, transparent)' : '1px solid transparent',
                      cursor: 'pointer',
                      fontSize: 12.5,
                      fontWeight: isSelected ? 650 : 500,
                      textAlign: 'left'
                    }}
                  >
                    <span style={{ fontSize: 16 }}>{tab.icon}</span>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span>{tab.label}</span>
                      <span style={{ fontSize: 10, color: isSelected ? 'var(--info)' : 'var(--text-muted)' }}>{tab.sub}</span>
                    </div>
                  </button>
                )
              })}
            </aside>
    
            {/* Main Content */}
            <main style={{ flex: 1, padding: 24, minWidth: 0, display: 'flex', flexDirection: 'column', overflowY: 'auto', background: 'var(--bg)', gap: 18 }}>
              {activeTab === 'schedules' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Platform Selector (if multiplatform) */}
                  {availablePlatforms.length > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 0' }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        Configure Platform:
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {availablePlatforms.map((plat) => {
                          const isPlatActive = selectedPlatform === plat
                          return (
                            <button
                              key={plat}
                              type="button"
                              data-testid={`project-settings-platform-${plat}`}
                              onClick={() => setSelectedPlatform(plat)}
                              style={{
                                padding: '5px 12px',
                                borderRadius: 6,
                                fontSize: 11.5,
                                fontWeight: 650,
                                cursor: 'pointer',
                                background: isPlatActive ? 'color-mix(in srgb, var(--info) 25%, transparent)' : 'var(--surface-1)',
                                color: isPlatActive ? 'var(--info)' : 'var(--text-muted)',
                                border: isPlatActive ? '1px solid color-mix(in srgb, var(--info) 50%, transparent)' : '1px solid var(--border)',
                                textTransform: 'capitalize'
                              }}
                            >
                              {plat === 'slack' ? '⚡ Slack' : plat === 'whatsapp' ? '📱 WhatsApp' : plat === 'teams' ? '👥 Teams' : `🌐 ${plat}`}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
    
                  {/* 1. Schedule Toggle */}
                  <div style={{ ...cardBoxStyle, alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 650, color: 'var(--text)' }}>Auto-Scrape Schedule & Ingestion</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>Poll messages and unread events for this active freelancer card</div>
                    </div>
                    <button
                      type="button"
                      data-testid="schedule-enabled-toggle"
                      onClick={() => setScheduleEnabled((prev) => !prev)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        background: scheduleEnabled ? 'color-mix(in srgb, var(--success) 20%, transparent)' : 'var(--border)',
                        color: scheduleEnabled ? 'var(--success)' : 'var(--text-muted)',
                        border: scheduleEnabled ? '1px solid color-mix(in srgb, var(--success) 40%, transparent)' : '1px solid var(--border)'
                      }}
                    >
                      {scheduleEnabled ? 'Schedule Enabled' : 'Schedule Paused'}
                    </button>
                  </div>
    
                  {/* 2. Intervals Selector */}
                  <div style={{ ...cardBoxStyle, flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 650, color: 'var(--text)' }}>Polling Interval (Pacing & Refresh Frequency)</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>Configured heartbeat pacing for checking new inbound messages</div>
                      </div>
                      <span
                        data-testid="active-interval-badge"
                        style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-label)', background: 'color-mix(in srgb, var(--accent) 15%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)', padding: '3px 9px', borderRadius: 6 }}
                      >
                        {scheduleInterval < 1 ? `${Math.round(scheduleInterval * 60)}s` : `${scheduleInterval}m`} active
                      </span>
                    </div>
    
                    <div data-testid="schedule-interval-select" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                      {SCHEDULE_INTERVAL_OPTIONS.map((opt) => {
                        const isSelected = Math.abs(scheduleInterval - opt.value) < 0.01
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            data-testid={`schedule-interval-${opt.label}`}
                            onClick={() => setScheduleInterval(opt.value)}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '12px 10px',
                              borderRadius: 8,
                              cursor: 'pointer',
                              background: isSelected ? 'color-mix(in srgb, var(--info) 20%, transparent)' : 'var(--surface-1)',
                              border: isSelected ? '1px solid color-mix(in srgb, var(--info) 50%, transparent)' : '1px solid var(--border)'
                            }}
                          >
                            <span style={{ fontSize: 16, fontWeight: 700, color: isSelected ? 'var(--info)' : 'var(--text-secondary)' }}>{opt.label}</span>
                            <span style={{ fontSize: 10, color: isSelected ? 'var(--info)' : 'var(--text-muted)', marginTop: 3 }}>{opt.sublabel}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
    
                  {/* 3. Engine Mode */}
                  <div style={{ ...cardBoxStyle, flexDirection: 'column', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 650, color: 'var(--text)' }}>Ingestion & Dispatch Engine Mode</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>Execution pipeline for background scraping and replies</div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <button
                        type="button"
                        data-testid="engine-mode-direct_api"
                        onClick={() => setEngineMode('direct_api')}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 12,
                          padding: 14,
                          borderRadius: 8,
                          cursor: 'pointer',
                          textAlign: 'left',
                          background: engineMode === 'direct_api' ? 'color-mix(in srgb, var(--info) 18%, transparent)' : 'var(--surface-1)',
                          border: engineMode === 'direct_api' ? '1px solid color-mix(in srgb, var(--info) 50%, transparent)' : '1px solid var(--border)'
                        }}
                      >
                        <span style={{ fontSize: 20 }}>⚡</span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13, color: engineMode === 'direct_api' ? 'var(--info)' : 'var(--text-secondary)' }}>Direct API Mode (Fastest)</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3, lineHeight: 1.3 }}>~150ms zero-DOM token requests. High-efficiency network polling.</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid="engine-mode-browser"
                        onClick={() => setEngineMode('browser')}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 12,
                          padding: 14,
                          borderRadius: 8,
                          cursor: 'pointer',
                          textAlign: 'left',
                          background: engineMode === 'browser' ? 'color-mix(in srgb, var(--accent) 18%, transparent)' : 'var(--surface-1)',
                          border: engineMode === 'browser' ? '1px solid color-mix(in srgb, var(--accent) 50%, transparent)' : '1px solid var(--border)'
                        }}
                      >
                        <span style={{ fontSize: 20 }}>🌐</span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13, color: engineMode === 'browser' ? 'var(--accent-label)' : 'var(--text-secondary)' }}>Browser DOM Scraper</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3, lineHeight: 1.3 }}>Full webview DOM automation. Emulates interactive user browsing.</div>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              )}
    
              {activeTab === 'channels' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 650, color: 'var(--text)' }}>Monitored Channels ({channelsList.length})</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>Channels tracked for inbound asks and agent synthesis</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAllowDms((prev) => (prev === 'on' ? 'off' : 'on'))}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        background: allowDms === 'on' ? 'color-mix(in srgb, var(--success) 15%, transparent)' : 'var(--border)',
                        color: allowDms === 'on' ? 'var(--success)' : 'var(--text-muted)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      DMs: {allowDms.toUpperCase()}
                    </button>
                  </div>
    
                  {channelsList.length === 0 ? (
                    <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12.5, background: 'var(--surface-1)', borderRadius: 8, border: '1px dashed var(--border)' }}>
                      No channels configured yet for this card. Log in to the workspace to discover channels.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 340, overflowY: 'auto' }}>
                      {channelsList.map((ch, idx) => (
                        <div key={ch.id || idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span>{ch.isPrivate ? '🔒' : '#'}</span>
                            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{ch.name}</span>
                            {ch.isDm && <span style={{ fontSize: 9.5, padding: '1px 6px', borderRadius: 4, background: 'color-mix(in srgb, var(--accent) 15%, transparent)', color: 'var(--accent-label)' }}>Direct Message</span>}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: 10, fontWeight: 650, padding: '2px 7px', borderRadius: 4, background: ch.agentRead ? 'color-mix(in srgb, var(--success) 12%, transparent)' : 'var(--surface-1)', color: ch.agentRead ? 'var(--success)' : 'var(--text-muted)' }}>Read Monitored</span>
                            <span style={{ fontSize: 10, fontWeight: 650, padding: '2px 7px', borderRadius: 4, background: ch.agentWrite ? 'color-mix(in srgb, var(--info) 15%, transparent)' : 'var(--surface-1)', color: ch.agentWrite ? 'var(--info)' : 'var(--text-muted)' }}>Write Enabled</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
    
              {activeTab === 'rules' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ ...cardBoxStyle, alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 650, color: 'var(--text)' }}>Card Visibility on Dashboard Overview</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>When hidden, this card is archived from the main dashboard cards grid</div>
                    </div>
                    <button
                      type="button"
                      data-testid="toggle-hide-dashboard-btn"
                      onClick={() => setHideFromDashboard((prev) => !prev)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        background: hideFromDashboard ? 'color-mix(in srgb, var(--danger) 20%, transparent)' : 'color-mix(in srgb, var(--success) 20%, transparent)',
                        color: hideFromDashboard ? 'var(--danger)' : 'var(--success)',
                        border: hideFromDashboard ? '1px solid color-mix(in srgb, var(--danger) 40%, transparent)' : '1px solid color-mix(in srgb, var(--success) 40%, transparent)'
                      }}
                    >
                      {hideFromDashboard ? 'Card Hidden' : 'Card Visible'}
                    </button>
                  </div>
    
                  <div style={{ ...cardBoxStyle, alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 650, color: 'var(--text)' }}>Mute Desktop Notifications</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>Silence audio chimes and OS desktop banners for events on this card</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMuted((prev) => !prev)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        background: muted ? 'color-mix(in srgb, var(--warning) 20%, transparent)' : 'var(--border)',
                        color: muted ? 'var(--warning)' : 'var(--text-muted)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      {muted ? 'Muted' : 'Unmuted'}
                    </button>
                  </div>
    
                  {onOpenDashboardRules && (
                    <div style={{ ...cardBoxStyle, alignItems: 'center', justifyContent: 'space-between', background: 'color-mix(in srgb, var(--accent) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)' }}>
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 650, color: 'var(--accent-label)' }}>Advanced Dashboard Rules & Visibility Hub</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>Customize activity feeds, attention alerts & decision vault rules</div>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenDashboardRules}
                        style={{ padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 650, cursor: 'pointer', background: 'color-mix(in srgb, var(--accent) 25%, transparent)', color: 'var(--accent-label)', border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)' }}
                      >
                        🎛️ Open Dashboard Edit
                      </button>
                    </div>
                  )}
                </div>
              )}
            </main>
          </div>
    
          {/* Footer */}
          <footer
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 22px',
              borderTop: '1px solid var(--border)',
              background: 'var(--surface-1)'
            }}
          >
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              Instant update: Changes synchronize directly to active card state
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                style={{ padding: '7px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', background: 'var(--surface-2)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="save-project-settings-btn"
                onClick={() => void handleSave()}
                disabled={isSaving}
                style={{
                  padding: '7px 18px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  background: 'var(--accent)',
                  color: 'var(--accent-text)',
                  border: '1px solid var(--info)',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </footer>
        </div>
    </>
  )
}
