import React from 'react'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'

export function RightTabActionSidebardiv2({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element | null {
  const { currentUrl, activeTabTitle, platformControl, companyName, profileName, projectName, projectClient, projectDescription, platform, connectionStatus, cardType, agentModel, agentWriteEnabled, isDashboard, onOpenDashboardSettings, onOpenDashboardEdit, onOpenProjectSettings, onOpenAgentPrompt, onOpenAgentWorking, onOpenProjectObservability, onOpenProjectCardLogs, onOpenTabObservability, activeView, triggerTabObservability, domain, platformLabel, platformIcon, resolvedAgentTitle, resolvedShortModel, actionBtnStyle, infoBoxStyle, agentBtnBaseStyle } = c
  return (
    <>
        <div
          style={{
            flex: 1,
            padding: '16px',
            overflowY: 'auto',
            overflowX: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}
        >
          {activeView === 'agent' ? (
            /* =======================================================
               PANEL 2: CURRENT AGENT INFORMATION & SPLIT VIEW CONTROL
               ======================================================= */
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 16
              }}
            >
              {/* Agent Identity Card */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 10,
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                }}
              >
                {/* Header Row: Label & Status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                    Current Agent
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      color: agentWriteEnabled ? '#4ade80' : '#94a3b8',
                      background: agentWriteEnabled ? 'rgba(74, 222, 128, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                      border: `1px solid ${agentWriteEnabled ? 'rgba(74, 222, 128, 0.25)' : 'rgba(255, 255, 255, 0.1)'}`,
                      padding: '2px 8px',
                      borderRadius: 12,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <span>●</span> {agentWriteEnabled ? 'Write Enabled' : 'Read Monitored'}
                  </span>
                </div>
    
                {/* Title & Agent Tagline */}
                <div>
                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 700,
                      color: '#f8fafc',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}
                  >
                    <span>🤖</span>
                    <span>{resolvedAgentTitle}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4, lineHeight: 1.4 }}>
                    Autonomous AI agent managing and synthesizing {platformLabel} channels, communications, and responses.
                  </div>
                </div>
    
                {/* Context Details Grid */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {/* Project Card */}
                  <div style={infoBoxStyle}>
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Associated Project Card</div>
                    <div style={{ fontSize: 12.5, fontWeight: 650, color: '#c084fc', marginTop: 2 }}>
                      📁 {projectName || 'Standalone Card'}
                    </div>
                    {projectClient && (
                      <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>
                        Client: {projectClient}
                      </div>
                    )}
                  </div>
    
                  {/* Company & Model Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div style={infoBoxStyle}>
                      <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Company Scope</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        🏢 {companyName || 'Default Company'}
                      </div>
                    </div>
    
                    <div style={infoBoxStyle}>
                      <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>AI Model</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#93c5fd', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={agentModel || 'Nemotron 3.5'}>
                        🧠 {resolvedShortModel}
                      </div>
                    </div>
                  </div>
    
                  {/* Agent Action Buttons: Agent Prompt & Agent Working */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
                    <button
                      type="button"
                      data-testid="right-sidebar-agent-prompt-btn"
                      onClick={onOpenAgentPrompt}
                      style={{
                        ...agentBtnBaseStyle,
                        background: isDashboard ? 'rgba(234, 179, 8, 0.15)' : 'rgba(99, 102, 241, 0.15)',
                        border: `1px solid ${isDashboard ? 'rgba(234, 179, 8, 0.35)' : 'rgba(99, 102, 241, 0.35)'}`,
                        color: isDashboard ? '#fde047' : '#a5b4fc'
                      }}
                    >
                      <span>{isDashboard ? '📊' : '📝'}</span>
                      <span>{isDashboard ? 'Dashboard AI Prompts & Personas' : 'Agent Prompt & Personas'}</span>
                    </button>
    
                    <button
                      type="button"
                      data-testid="right-sidebar-agent-working-btn"
                      onClick={onOpenAgentWorking}
                      style={{
                        ...agentBtnBaseStyle,
                        background: 'rgba(234, 179, 8, 0.12)',
                        border: '1px solid rgba(234, 179, 8, 0.3)',
                        color: '#fde047'
                      }}
                    >
                      <span>⚡</span>
                      <span>{isDashboard ? 'Dashboard Ingestion & Analysis Audit' : 'Agent Working & Execution Logs'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* =======================================================
               PANEL 1: CURRENT TAB ACTIONS & TOOLS (EXISTING COMPREHENSIVE VIEW)
               ======================================================= */
            <>
              {/* Active Tab Comprehensive Info Card */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 10,
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                }}
              >
                {/* Header Row: Label & Status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                    Active Tab
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      color: '#4ade80',
                      background: 'rgba(74, 222, 128, 0.1)',
                      border: '1px solid rgba(74, 222, 128, 0.25)',
                      padding: '2px 8px',
                      borderRadius: 12,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <span>●</span> {connectionStatus || 'Connected'}
                  </span>
                </div>
    
                {/* Title & URL */}
                <div>
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 650,
                      color: '#f8fafc',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                    title={activeTabTitle || domain || 'Browser Tab'}
                  >
                    {activeTabTitle || domain || 'Browser Tab'}
                  </div>
                  {currentUrl && (
                    <div
                      style={{
                        fontSize: 11,
                        color: '#94a3b8',
                        background: 'rgba(0, 0, 0, 0.35)',
                        padding: '5px 8px',
                        borderRadius: 6,
                        fontFamily: 'monospace',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        marginTop: 6
                      }}
                      title={currentUrl}
                    >
                      {currentUrl}
                    </div>
                  )}
                </div>
    
                {/* Context Details Grid */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 2 }}>
                  {/* Row 1: Company Scope and Card / App Type */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div style={infoBoxStyle}>
                      <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Company Scope</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        🏢 {companyName || 'Default Company'}
                      </div>
                    </div>
    
                    <div style={infoBoxStyle}>
                      <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Card / App Type</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {platform ? `${platformIcon} ${platform.toUpperCase()}` : `🌐 ${cardType || 'Web Tab'}`}
                      </div>
                    </div>
                  </div>
    
                  {/* Row 2: Profile Identity */}
                  <div style={infoBoxStyle}>
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Profile Identity</div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#cbd5e1',
                        marginTop: 2,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        wordBreak: 'break-all'
                      }}
                      title={profileName || 'Active Profile'}
                    >
                      <span style={{ flexShrink: 0 }}>👤</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {profileName || 'Active Profile'}
                      </span>
                    </div>
                  </div>
    
                  {/* Row 3: Project Card */}
                  <div style={infoBoxStyle}>
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Project Card</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={projectName || 'Standalone Tab'}>
                      📁 {projectName || 'Standalone Tab'}
                    </div>
                    {projectClient && (
                      <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                        Client: {projectClient}
                      </div>
                    )}
                  </div>
                </div>
    
                {projectDescription && (
                  <div
                    style={{
                      fontSize: 11,
                      color: '#94a3b8',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 6,
                      padding: '6px 10px',
                      lineHeight: 1.4
                    }}
                  >
                    {projectDescription}
                  </div>
                )}
              </div>
    
              {/* Available Actions Section */}
              {isDashboard ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                    Dashboard Actions
                  </div>
    
                  {/* 1. Dashboard Edit */}
                  <button
                    type="button"
                    data-testid="right-sidebar-dashboard-edit-btn"
                    onClick={onOpenDashboardEdit || onOpenDashboardSettings}
                    style={actionBtnStyle('linear-gradient(135deg, rgba(234, 179, 8, 0.15) 0%, rgba(161, 98, 7, 0.2) 100%)', 'rgba(234, 179, 8, 0.4)')}
                  >
                    <span style={{ fontSize: 20 }}>🎛️</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: '#fde047' }}>
                        Dashboard Edit: Cards & Rules
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                        Manage visible cards, chat feeds, rule overrides, and alert settings
                      </div>
                    </div>
                  </button>
    
                  {/* 1C. Project Card Logs */}
                  {onOpenProjectCardLogs && (
                    <button
                      type="button"
                      data-testid="right-sidebar-project-logs-action-btn"
                      onClick={onOpenProjectCardLogs}
                      style={actionBtnStyle('rgba(168, 85, 247, 0.08)', 'rgba(168, 85, 247, 0.25)')}
                    >
                      <span style={{ fontSize: 20 }}>📜</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 650, fontSize: 13, color: '#c084fc' }}>
                          Project Card Logs
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                          15-minute live stream of schedules, scrape cycles, AI actions, and rate limits
                        </div>
                      </div>
                    </button>
                  )}
    
                  {/* 2. Project Observability & Security */}
                  <button
                    type="button"
                    data-testid="right-sidebar-project-observability-btn"
                    onClick={() => {
                      if (onOpenProjectObservability) {
                        onOpenProjectObservability()
                      } else {
                        onOpenTabObservability?.('security')
                      }
                    }}
                    style={actionBtnStyle('rgba(34, 197, 94, 0.08)', 'rgba(34, 197, 94, 0.25)')}
                  >
                    <span style={{ fontSize: 20 }}>🛡️</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: '#4ade80' }}>
                        Project Observability & Security
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                        4-factor ban detection radar, pacing jitter, and live network telemetry
                      </div>
                    </div>
                  </button>
    
                  {/* 3. Project Card Settings */}
                  {(onOpenProjectSettings || onOpenDashboardSettings) && (
                    <button
                      type="button"
                      data-testid="right-sidebar-project-settings-action-btn"
                      onClick={onOpenProjectSettings || onOpenDashboardSettings}
                      style={actionBtnStyle('rgba(59, 130, 246, 0.08)', 'rgba(59, 130, 246, 0.25)')}
                    >
                      <span style={{ fontSize: 20 }}>⚙️</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 650, fontSize: 13, color: '#60a5fa' }}>
                          Project Card Settings
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                          Configure scrape intervals (20s, 30s, 1m, 5m), engine mode & channels
                        </div>
                      </div>
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                    Available Actions
                  </div>
    
                  {/* 1. Platform Control Suite Button (if available) */}
                  {platformControl && (
                    <button
                      type="button"
                      onClick={platformControl.onClick}
                      data-testid="right-sidebar-platform-control-btn"
                      style={actionBtnStyle('linear-gradient(135deg, rgba(37, 99, 235, 0.15) 0%, rgba(30, 58, 138, 0.2) 100%)', 'rgba(59, 130, 246, 0.4)')}
                    >
                      <span style={{ fontSize: 20 }}>⚙️</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 650, fontSize: 13, color: '#60a5fa' }}>
                          {platformControl.label}
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                          {platformControl.hint ?? 'Manage channel matrix, scraping intervals, and live audit logs'}
                        </div>
                      </div>
                    </button>
                  )}
    
                  {/* 2. All APIs & Endpoints Button */}
                  <button
                    type="button"
                    data-testid="right-sidebar-all-apis-btn"
                    onClick={() => triggerTabObservability('apis')}
                    style={actionBtnStyle('rgba(59, 130, 246, 0.08)', 'rgba(59, 130, 246, 0.25)')}
                  >
                    <span style={{ fontSize: 20 }}>🌐</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: '#93c5fd' }}>
                        All APIs & Endpoints
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                        Inspect live endpoints, cURL syntax, headers & in-browser replay runner
                      </div>
                    </div>
                  </button>
    
                  {/* 3. All Caches & Storage Values Button */}
                  <button
                    type="button"
                    data-testid="right-sidebar-all-caches-btn"
                    onClick={() => triggerTabObservability('storage')}
                    style={actionBtnStyle('rgba(168, 85, 247, 0.08)', 'rgba(168, 85, 247, 0.25)')}
                  >
                    <span style={{ fontSize: 20 }}>🍪</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: '#c084fc' }}>
                        All Caches & Storage Values
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                        Live cookie flags, local storage tokens, and access frequency hit counters
                      </div>
                    </div>
                  </button>
    
                  {/* 4. Current Tab Observability & Security Button */}
                  <button
                    type="button"
                    data-testid="right-sidebar-tab-security-btn"
                    onClick={() => triggerTabObservability('security')}
                    style={actionBtnStyle('rgba(34, 197, 94, 0.08)', 'rgba(34, 197, 94, 0.25)')}
                  >
                    <span style={{ fontSize: 20 }}>🛡️</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: '#4ade80' }}>
                        Current Tab Observability & Security
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                        4-factor ban detection radar, polling pacing, and agent write velocity
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
    </>
  )
}
