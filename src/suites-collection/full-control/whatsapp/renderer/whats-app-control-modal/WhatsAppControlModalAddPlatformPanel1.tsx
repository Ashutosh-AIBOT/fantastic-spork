import React from 'react'
import { ScrapeLogExplorer } from '../../../../../cards-collection/freelancer/renderer'
import type { WhatsAppControlModalCtx } from './useWhatsAppControlModal'

export function WhatsAppControlModalAddPlatformPanel1({ c }: { c: WhatsAppControlModalCtx }): React.JSX.Element | null {
  const { onClose, project, source, activeTab, setActiveTab, selectedDashboard, channelSearch, setChannelSearch, channelsLoading, savingChannels, channelsError, scheduleEnabled, intervalMinutes, engineMode, savingSchedule, manualSyncing, syncFeedback, filteredChannels, grouped, clearAllPermissions, selectAllDashboard, handleSaveChannels, handleUpdateSchedule, handleUpdateEngineMode, handleManualScrapeNow, renderGroup } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel"
          data-testid="whatsapp-control-modal"
          style={{
            width: 'min(1440px, 98vw)',
            height: 'min(92vh, 920px)',
            maxHeight: 'min(92vh, 920px)',
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            background: '#090d16',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: 14,
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)'
          }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="WhatsApp Workspace Control"
        >
          {/* Header */}
          <header
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 24px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              background: 'rgba(15, 23, 42, 0.85)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ fontSize: 24 }}>💬</span>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>
                  WhatsApp Control · {source.workspaceName || project.name}
                </h2>
                <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>
                  Chat &amp; contact discovery • Rapid ingestion scheduling • Detailed scraping logs
                </p>
              </div>
            </div>
    
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {syncFeedback && (
                <span style={{ fontSize: 12, color: '#25d366', background: 'rgba(37, 211, 102, 0.12)', padding: '4px 10px', borderRadius: 6 }}>
                  {syncFeedback}
                </span>
              )}
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleManualScrapeNow()}
                disabled={manualSyncing}
                style={{
                  fontSize: 12,
                  fontWeight: 650,
                  padding: '6px 14px',
                  background: '#25d366',
                  color: '#090d16',
                  border: 'none',
                  borderRadius: 8,
                  cursor: manualSyncing ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <span>{manualSyncing ? '⏳ Scraping…' : '▶ Scrape Now'}</span>
              </button>
              <button
                type="button"
                className="btn ghost btn-sm"
                onClick={onClose}
                aria-label="Close"
                style={{ fontSize: 13, color: '#94a3b8', padding: '6px 12px' }}
              >
                ✕ Close
              </button>
            </div>
          </header>
    
          {/* 2-Column Body */}
          <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {/* Left Navigation Rail */}
            <aside
              style={{
                width: 270,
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
                data-testid="tab-channels"
                onClick={() => setActiveTab('channels')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: 8,
                  background: activeTab === 'channels' ? 'rgba(37, 211, 102, 0.15)' : 'transparent',
                  color: activeTab === 'channels' ? '#86efac' : '#cbd5e1',
                  border: activeTab === 'channels' ? '1px solid rgba(37, 211, 102, 0.4)' : '1px solid transparent',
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
                <span style={{ fontSize: 10, color: '#25d366', background: 'rgba(37, 211, 102, 0.12)', padding: '2px 6px', borderRadius: 4 }}>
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
                  background: activeTab === 'schedules' ? 'rgba(37, 211, 102, 0.15)' : 'transparent',
                  color: activeTab === 'schedules' ? '#86efac' : '#cbd5e1',
                  border: activeTab === 'schedules' ? '1px solid rgba(37, 211, 102, 0.4)' : '1px solid transparent',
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
                <span style={{ fontSize: 11, color: scheduleEnabled ? '#4ade80' : '#94a3b8', background: 'rgba(255, 255, 255, 0.06)', padding: '2px 6px', borderRadius: 4 }}>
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
                  background: activeTab === 'logs' ? 'rgba(37, 211, 102, 0.15)' : 'transparent',
                  color: activeTab === 'logs' ? '#86efac' : '#cbd5e1',
                  border: activeTab === 'logs' ? '1px solid rgba(37, 211, 102, 0.4)' : '1px solid transparent',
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
    
              {/* Ingestion Engine Mode */}
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 8px 8px' }}>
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
                      background: engineMode === 'direct_api' ? 'rgba(37, 211, 102, 0.15)' : 'rgba(255,255,255,0.02)',
                      border: engineMode === 'direct_api' ? '1px solid rgba(37, 211, 102, 0.4)' : '1px solid rgba(255,255,255,0.06)',
                      cursor: 'pointer'
                    }}
                  >
                    <input
                      type="radio"
                      name="waEngineMode"
                      value="direct_api"
                      checked={engineMode === 'direct_api'}
                      onChange={() => void handleUpdateEngineMode('direct_api')}
                      style={{ accentColor: '#25d366' }}
                    />
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: engineMode === 'direct_api' ? '#86efac' : '#cbd5e1' }}>
                        ⚡ Rapid Web Store Engine
                      </div>
                      <div style={{ fontSize: 10, color: '#94a3b8' }}>~100ms internal store</div>
                    </div>
                  </label>
    
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 6,
                      background: engineMode === 'browser' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255,255,255,0.02)',
                      border: engineMode === 'browser' ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid rgba(255,255,255,0.06)',
                      cursor: 'pointer'
                    }}
                  >
                    <input
                      type="radio"
                      name="waEngineMode"
                      value="browser"
                      checked={engineMode === 'browser'}
                      onChange={() => void handleUpdateEngineMode('browser')}
                      style={{ accentColor: '#3b82f6' }}
                    />
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: engineMode === 'browser' ? '#bfdbfe' : '#cbd5e1' }}>
                        🌐 Browser DOM Engine
                      </div>
                      <div style={{ fontSize: 10, color: '#94a3b8' }}>Headless WebContentsView</div>
                    </div>
                  </label>
                </div>
              </div>
    
              {/* Partition Card */}
              <div style={{ marginTop: 'auto', padding: '10px 12px', borderRadius: 8, background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.06)', fontSize: 11, color: '#94a3b8' }}>
                <div style={{ fontWeight: 600, color: '#cbd5e1', marginBottom: 4 }}>Session Partition</div>
                <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#25d366', wordBreak: 'break-all' }}>
                  persist:profile-{source.profileId || 'default'}-whatsapp
                </div>
              </div>
            </aside>
    
            {/* Right Main Panel */}
            <main style={{ flex: 1, overflowY: 'auto', padding: '24px 32px', background: '#090d16', display: 'flex', flexDirection: 'column' }}>
              {activeTab === 'channels' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
                        WhatsApp Permissions &amp; Chat Matrix
                      </h3>
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: '#94a3b8' }}>
                        Configure permissions for Dashboard Analytics, Agent Read Context, and Agent Write Dispatch across WhatsApp chats &amp; contacts.
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button
                        type="button"
                        className="btn ghost btn-sm"
                        onClick={clearAllPermissions}
                        style={{ fontSize: 12, padding: '5px 10px' }}
                      >
                        Clear all
                      </button>
                      <button
                        type="button"
                        className="btn ghost btn-sm"
                        onClick={selectAllDashboard}
                        style={{ fontSize: 12, padding: '5px 10px' }}
                      >
                        Select all
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => void handleSaveChannels()}
                        disabled={savingChannels}
                        style={{ fontSize: 12, padding: '6px 14px', background: '#25d366', color: '#090d16', fontWeight: 650, borderRadius: 6, border: 'none', cursor: 'pointer' }}
                      >
                        {savingChannels ? 'Saving…' : 'Save Permissions'}
                      </button>
                    </div>
                  </div>
    
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Search WhatsApp chats or contacts…"
                      value={channelSearch}
                      onChange={(e) => setChannelSearch(e.target.value)}
                      style={{ flex: 1, background: '#1e293b', border: '1px solid #334155', borderRadius: 6, padding: '8px 12px', color: '#f8fafc', fontSize: 13 }}
                    />
                  </div>
    
                  {channelsError && (
                    <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: 6, color: '#fca5a5', fontSize: 12 }}>
                      ⚠️ {channelsError}
                    </div>
                  )}
    
                  {channelsLoading ? (
                    <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                      Discovering WhatsApp chats &amp; contacts…
                    </div>
                  ) : filteredChannels.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 16px', color: '#94a3b8' }}>
                      <p style={{ fontWeight: 600, fontSize: 14, color: '#e2e8f0', marginBottom: 6 }}>
                        No active conversations found
                      </p>
                      <p style={{ fontSize: 12 }}>
                        Only conversations with a minimum of 1 message are displayed. New conversations will appear automatically as soon as messages are received or sent.
                      </p>
                    </div>
                  ) : (
                    <>
                      {renderGroup('Direct Chats', grouped.directChats, 'No direct chats discovered.')}
                      {renderGroup('Group Chats', grouped.groupChats, 'No group chats discovered.')}
                    </>
                  )}
                </div>
              )}
    
              {activeTab === 'schedules' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
                      Automated Ingestion Schedule
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: 12, color: '#94a3b8' }}>
                      Set automatic sync frequency for WhatsApp messages. Rapid polling checks for newly received messages.
                    </p>
                  </div>
    
                  <div style={{ background: '#131b2e', border: '1px solid #1e293b', borderRadius: 8, padding: 18 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 16 }}>
                      <input
                        type="checkbox"
                        checked={scheduleEnabled}
                        onChange={(e) => void handleUpdateSchedule(e.target.checked, intervalMinutes)}
                        style={{ accentColor: '#25d366' }}
                      />
                      <strong style={{ fontSize: 14 }}>Enable Automated Background Scraping</strong>
                    </label>
    
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <span style={{ fontSize: 13, color: '#94a3b8' }}>Ingestion Interval:</span>
                      {[0.333, 1, 5, 15, 60].map((interval) => (
                        <button
                          key={interval}
                          type="button"
                          onClick={() => void handleUpdateSchedule(scheduleEnabled, interval)}
                          disabled={savingSchedule}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            background: intervalMinutes === interval ? '#25d366' : '#1e293b',
                            color: intervalMinutes === interval ? '#090d16' : '#cbd5e1',
                            border: '1px solid #334155',
                            cursor: 'pointer'
                          }}
                        >
                          {interval === 0.333 ? '20s (Rapid)' : `${interval}m`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
    
              {activeTab === 'logs' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
                      WhatsApp Scraping &amp; Sync Audit Logs
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: 12, color: '#94a3b8' }}>
                      Detailed history of automated and manual sync executions for WhatsApp.
                    </p>
                  </div>
                  <ScrapeLogExplorer projectId={project.id} sourceId={source.id} platform="whatsapp" />
                </div>
              )}
            </main>
          </div>
        </div>
    </>
  )
}
