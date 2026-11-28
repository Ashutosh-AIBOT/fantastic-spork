import React from 'react'
import type { ProjectSettingsHubModalCtx } from './useProjectSettingsHubModal'
import { SCHEDULE_INTERVAL_OPTIONS, cardBoxStyle } from './parts'

export function ProjectSettingsHubModalAddPlatformPanel1({ c }: { c: ProjectSettingsHubModalCtx }): React.JSX.Element | null {
  const { project, onClose, onOpenDashboardRules, activeTab, setActiveTab, workflowStatus, setWorkflowStatus, muted, setMuted, selectedPlatform, setSelectedPlatform, scheduleEnabled, setScheduleEnabled, scheduleInterval, setScheduleInterval, engineMode, setEngineMode, allowDms, setAllowDms, hideFromDashboard, setHideFromDashboard, isSaving, availablePlatforms, handleSave, channelsList } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel u-text u-bg u-bd u-sh-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-settings-title"
          style={{ width: 'min(980px, 94vw)', height: 'min(82vh, 680px)', maxHeight: 'min(82vh, 680px)', padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 12 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <header
            className="u-bb u-s1" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 22px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                className="u-wash-info u-bd-info-soft" style={{ width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}
              >
                ⚙️
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h2 id="project-settings-title" className="u-text" style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                    {project.name}
                  </h2>
                  <span className="u-info u-wash-info u-bd-info-soft" style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 4 }}>
                    📁 Freelancer Project Card
                  </span>
                  <span className="u-muted u-s1" style={{ fontSize: 10, fontFamily: 'monospace', padding: '2px 6px', borderRadius: 4 }}>
                    {project.id}
                  </span>
                </div>
                <div className="u-muted" style={{ margin: '3px 0 0', fontSize: 12 }}>
                  Client: <strong className="u-sec">{project.clientName}</strong> · Scrape schedules, polling intervals, engine mode & channels
                </div>
              </div>
            </div>
    
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                data-testid="workflow-status-toggle"
                onClick={() => setWorkflowStatus((prev) => (prev === 'active' ? 'stopped' : 'active'))}
                className={['u-dyn-bd', (workflowStatus === 'active' ? 'u-wash-ok' : 'u-wash-bad'), (workflowStatus === 'active' ? 'u-ok' : 'u-bad')].filter(Boolean).join(' ')} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 20, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', '--dyn-bd': `1px solid ${workflowStatus === 'active' ? 'color-mix(in srgb, var(--success) 35%, transparent)' : 'color-mix(in srgb, var(--danger) 35%, transparent)'}` }}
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
                className="u-clear u-bd u-muted" style={{ fontSize: 18, width: 32, height: 32, borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                ×
              </button>
            </div>
          </header>
    
          {/* Body */}
          <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {/* Left Navigation */}
            <aside
              className="u-br u-s1" style={{ width: 230, minWidth: 230, padding: '16px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}
            >
              <div className="u-muted" style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', padding: '0 8px 6px' }}>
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
                    className={['u-dyn-bd', (isSelected ? 'u-wash-info' : 'u-clear'), (isSelected ? 'u-info' : 'u-sec')].filter(Boolean).join(' ')} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8, '--dyn-bd': isSelected ? '1px solid color-mix(in srgb, var(--info) 35%, transparent)' : '1px solid transparent', cursor: 'pointer', fontSize: 12.5, fontWeight: isSelected ? 650 : 500, textAlign: 'left' }}
                  >
                    <span style={{ fontSize: 16 }}>{tab.icon}</span>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span>{tab.label}</span>
                      <span className={[(isSelected ? 'u-info' : 'u-muted')].filter(Boolean).join(' ')} style={{ fontSize: 10 }}>{tab.sub}</span>
                    </div>
                  </button>
                )
              })}
            </aside>
    
            {/* Main Content */}
            <main className="u-bg" style={{ flex: 1, padding: 24, minWidth: 0, display: 'flex', flexDirection: 'column', overflowY: 'auto', gap: 18 }}>
              {activeTab === 'schedules' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Platform Selector (if multiplatform) */}
                  {availablePlatforms.length > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 0' }}>
                      <span className="u-muted" style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase' }}>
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
                              className={[(isPlatActive ? 'u-wash-info' : 'u-s1'), (isPlatActive ? 'u-info' : 'u-muted'), (isPlatActive ? 'u-bd-info-soft' : 'u-bd')].filter(Boolean).join(' ')} style={{ padding: '5px 12px', borderRadius: 6, fontSize: 11.5, fontWeight: 650, cursor: 'pointer', textTransform: 'capitalize' }}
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
                      <div className="u-text" style={{ fontSize: 14, fontWeight: 650 }}>Auto-Scrape Schedule & Ingestion</div>
                      <div className="u-muted" style={{ fontSize: 11.5, marginTop: 2 }}>Poll messages and unread events for this active freelancer card</div>
                    </div>
                    <button
                      type="button"
                      data-testid="schedule-enabled-toggle"
                      onClick={() => setScheduleEnabled((prev) => !prev)}
                      className={[(scheduleEnabled ? 'u-wash-ok' : 'u-bg-border'), (scheduleEnabled ? 'u-ok' : 'u-muted'), (scheduleEnabled ? 'u-bd-ok-soft' : 'u-bd')].filter(Boolean).join(' ')} style={{ padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                    >
                      {scheduleEnabled ? 'Schedule Enabled' : 'Schedule Paused'}
                    </button>
                  </div>
    
                  {/* 2. Intervals Selector */}
                  <div style={{ ...cardBoxStyle, flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div className="u-text" style={{ fontSize: 13.5, fontWeight: 650 }}>Polling Interval (Pacing & Refresh Frequency)</div>
                        <div className="u-muted" style={{ fontSize: 11.5, marginTop: 2 }}>Configured heartbeat pacing for checking new inbound messages</div>
                      </div>
                      <span
                        data-testid="active-interval-badge"
                        className="u-accent u-wash-accent u-bd-accent-soft" style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 6 }}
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
                            className={[(isSelected ? 'u-wash-info' : 'u-s1'), (isSelected ? 'u-bd-info-soft' : 'u-bd')].filter(Boolean).join(' ')} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '12px 10px', borderRadius: 8, cursor: 'pointer' }}
                          >
                            <span className={[(isSelected ? 'u-info' : 'u-sec')].filter(Boolean).join(' ')} style={{ fontSize: 16, fontWeight: 700 }}>{opt.label}</span>
                            <span className={[(isSelected ? 'u-info' : 'u-muted')].filter(Boolean).join(' ')} style={{ fontSize: 10, marginTop: 3 }}>{opt.sublabel}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
    
                  {/* 3. Engine Mode */}
                  <div style={{ ...cardBoxStyle, flexDirection: 'column', gap: 12 }}>
                    <div>
                      <div className="u-text" style={{ fontSize: 13.5, fontWeight: 650 }}>Ingestion & Dispatch Engine Mode</div>
                      <div className="u-muted" style={{ fontSize: 11.5, marginTop: 2 }}>Execution pipeline for background scraping and replies</div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <button
                        type="button"
                        data-testid="engine-mode-direct_api"
                        onClick={() => setEngineMode('direct_api')}
                        className={[(engineMode === 'direct_api' ? 'u-wash-info' : 'u-s1'), (engineMode === 'direct_api' ? 'u-bd-info-soft' : 'u-bd')].filter(Boolean).join(' ')} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 8, cursor: 'pointer', textAlign: 'left' }}
                      >
                        <span style={{ fontSize: 20 }}>⚡</span>
                        <div>
                          <div className={[(engineMode === 'direct_api' ? 'u-info' : 'u-sec')].filter(Boolean).join(' ')} style={{ fontWeight: 700, fontSize: 13 }}>Direct API Mode (Fastest)</div>
                          <div className="u-muted" style={{ fontSize: 11, marginTop: 3, lineHeight: 1.3 }}>~150ms zero-DOM token requests. High-efficiency network polling.</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid="engine-mode-browser"
                        onClick={() => setEngineMode('browser')}
                        className={[(engineMode === 'browser' ? 'u-wash-accent' : 'u-s1'), (engineMode === 'browser' ? 'u-bd-accent-soft' : 'u-bd')].filter(Boolean).join(' ')} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 8, cursor: 'pointer', textAlign: 'left' }}
                      >
                        <span style={{ fontSize: 20 }}>🌐</span>
                        <div>
                          <div className={[(engineMode === 'browser' ? 'u-accent' : 'u-sec')].filter(Boolean).join(' ')} style={{ fontWeight: 700, fontSize: 13 }}>Browser DOM Scraper</div>
                          <div className="u-muted" style={{ fontSize: 11, marginTop: 3, lineHeight: 1.3 }}>Full webview DOM automation. Emulates interactive user browsing.</div>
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
                      <div className="u-text" style={{ fontSize: 14, fontWeight: 650 }}>Monitored Channels ({channelsList.length})</div>
                      <div className="u-muted" style={{ fontSize: 11.5, marginTop: 2 }}>Channels tracked for inbound asks and agent synthesis</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAllowDms((prev) => (prev === 'on' ? 'off' : 'on'))}
                      className={['u-bd', (allowDms === 'on' ? 'u-wash-ok' : 'u-bg-border'), (allowDms === 'on' ? 'u-ok' : 'u-muted')].filter(Boolean).join(' ')} style={{ padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                    >
                      DMs: {allowDms.toUpperCase()}
                    </button>
                  </div>
    
                  {channelsList.length === 0 ? (
                    <div className="u-muted u-s1 u-bd-dashed" style={{ padding: 32, textAlign: 'center', fontSize: 12.5, borderRadius: 8 }}>
                      No channels configured yet for this card. Log in to the workspace to discover channels.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 340, overflowY: 'auto' }}>
                      {channelsList.map((ch, idx) => (
                        <div key={ch.id || idx} className="u-s1 u-bd" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span>{ch.isPrivate ? '🔒' : '#'}</span>
                            <span className="u-text" style={{ fontSize: 13, fontWeight: 600 }}>{ch.name}</span>
                            {ch.isDm && <span className="u-wash-accent u-accent" style={{ fontSize: 9.5, padding: '1px 6px', borderRadius: 4 }}>Direct Message</span>}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className={[(ch.agentRead ? 'u-wash-ok' : 'u-s1'), (ch.agentRead ? 'u-ok' : 'u-muted')].filter(Boolean).join(' ')} style={{ fontSize: 10, fontWeight: 650, padding: '2px 7px', borderRadius: 4 }}>Read Monitored</span>
                            <span className={[(ch.agentWrite ? 'u-wash-info' : 'u-s1'), (ch.agentWrite ? 'u-info' : 'u-muted')].filter(Boolean).join(' ')} style={{ fontSize: 10, fontWeight: 650, padding: '2px 7px', borderRadius: 4 }}>Write Enabled</span>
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
                      <div className="u-text" style={{ fontSize: 13.5, fontWeight: 650 }}>Card Visibility on Dashboard Overview</div>
                      <div className="u-muted" style={{ fontSize: 11.5, marginTop: 2 }}>When hidden, this card is archived from the main dashboard cards grid</div>
                    </div>
                    <button
                      type="button"
                      data-testid="toggle-hide-dashboard-btn"
                      onClick={() => setHideFromDashboard((prev) => !prev)}
                      className={[(hideFromDashboard ? 'u-wash-bad' : 'u-wash-ok'), (hideFromDashboard ? 'u-bad' : 'u-ok'), (hideFromDashboard ? 'u-bd-bad-soft' : 'u-bd-ok-soft')].filter(Boolean).join(' ')} style={{ padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                    >
                      {hideFromDashboard ? 'Card Hidden' : 'Card Visible'}
                    </button>
                  </div>
    
                  <div style={{ ...cardBoxStyle, alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div className="u-text" style={{ fontSize: 13.5, fontWeight: 650 }}>Mute Desktop Notifications</div>
                      <div className="u-muted" style={{ fontSize: 11.5, marginTop: 2 }}>Silence audio chimes and OS desktop banners for events on this card</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMuted((prev) => !prev)}
                      className={['u-bd', (muted ? 'u-wash-warn' : 'u-bg-border'), (muted ? 'u-warn' : 'u-muted')].filter(Boolean).join(' ')} style={{ padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                    >
                      {muted ? 'Muted' : 'Unmuted'}
                    </button>
                  </div>
    
                  {onOpenDashboardRules && (
                    <div className="u-wash-accent u-bd-accent-soft" style={{ borderRadius: 10, padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div className="u-accent" style={{ fontSize: 13.5, fontWeight: 650 }}>Advanced Dashboard Rules & Visibility Hub</div>
                        <div className="u-muted" style={{ fontSize: 11.5, marginTop: 2 }}>Customize activity feeds, attention alerts & decision vault rules</div>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenDashboardRules}
                        className="u-wash-accent u-accent u-bd-accent-soft" style={{ padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 650, cursor: 'pointer' }}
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
            className="u-bt u-s1" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 22px' }}
          >
            <div className="u-muted" style={{ fontSize: 11.5 }}>
              Instant update: Changes synchronize directly to active card state
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="u-s2 u-sec u-bd" style={{ padding: '7px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="save-project-settings-btn"
                onClick={() => void handleSave()}
                disabled={isSaving}
                className="u-bg-accent u-on-accent u-bd-info u-sh-sm" style={{ padding: '7px 18px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: isSaving ? 'not-allowed' : 'pointer' }}
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </footer>
        </div>
    </>
  )
}
