import React from 'react'; import { XomniLogo } from '../../../components/XomniLogo'
import { SuiteViewButtons } from './SuiteViewButtons'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'
import { AgentActionButtons } from './AgentActionButtons'
import { DomainInfo } from '../../../components/browser/nav-mode'
import { SuiteLocked } from '../../../components/SuiteLocked'
export function RightTabActionSidebardiv2({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element | null {
  const { locked, suitePower, onOpenAddPower, currentUrl, activeTabTitle, platformControl, companyName, profileName, projectName, projectClient, projectDescription, platform, connectionStatus, cardType, agentModel, agentWriteEnabled, isDashboard, onOpenDashboardSettings, onOpenDashboardEdit, activeView, triggerTabObservability, domain, platformLabel, platformIcon, resolvedAgentTitle, resolvedShortModel, actionBtnStyle, infoBoxStyle } = c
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
                  background: 'var(--surface-1)',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                }}
              >
                {/* Header Row: Label & Status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                    Current Agent
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      color: agentWriteEnabled ? 'var(--success)' : 'var(--text-muted)',
                      background: agentWriteEnabled ? 'color-mix(in srgb, var(--success) 10%, transparent)' : 'var(--surface-2)',
                      border: `1px solid ${agentWriteEnabled ? 'color-mix(in srgb, var(--success) 25%, transparent)' : 'var(--border)'}`,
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
                      color: 'var(--text)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}
                  >
                    <XomniLogo size={18} />
                    <span>{resolvedAgentTitle}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.4 }}>
                    Autonomous AI agent managing and synthesizing {platformLabel} channels, communications, and responses.
                  </div>
                </div>
                {/* Context Details Grid */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {/* Project Card */}
                  <div style={infoBoxStyle}>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>Associated Project Card</div>
                    <div style={{ fontSize: 12.5, fontWeight: 650, color: 'var(--accent-text)', marginTop: 2 }}>
                      📁 {projectName || 'Standalone Card'}
                    </div>
                    {projectClient && (
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                        Client: {projectClient}
                      </div>
                    )}
                  </div>
                  {/* Company & Model Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div style={infoBoxStyle}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>Working Space Scope</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        🏢 {companyName || 'Default Working Space'}
                      </div>
                    </div>
    
                    <div style={infoBoxStyle}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>AI Model</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--info)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={agentModel || 'Nemotron 3.5'}>
                        🧠 {resolvedShortModel}
                      </div>
                    </div>
                  </div>
    
                  <DomainInfo />
                  {locked ? (
                    <div style={{ marginTop: 14 }}>
                      <SuiteLocked suiteName={suitePower?.suiteName ?? 'This'} message={`Add the ${suitePower?.suiteName} suite power for full control from the agent.`} onAddPower={onOpenAddPower} />
                    </div>
                  ) : (
                    <AgentActionButtons c={c} />
                  )}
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
                  background: 'var(--surface-1)',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                }}
              >
                {/* Header Row: Label & Status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                    Active Tab
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      color: 'var(--success)',
                      background: 'color-mix(in srgb, var(--success) 10%, transparent)',
                      border: '1px solid color-mix(in srgb, var(--success) 25%, transparent)',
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
                      color: 'var(--text)',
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
                        color: 'var(--text-muted)',
                        background: 'var(--surface-2)',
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
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>Working Space Scope</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        🏢 {companyName || 'Default Working Space'}
                      </div>
                    </div>
    
                    <div style={infoBoxStyle}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>Card / App Type</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {platform ? <>{platformIcon} {platform.toUpperCase()}</> : `🌐 ${cardType || 'Web Tab'}`}
                      </div>
                    </div>
                  </div>
    
                  {/* Row 2: Profile Identity */}
                  <div style={infoBoxStyle}>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>Profile Identity</div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--text-secondary)',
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
    
                  <DomainInfo />
                  {/* Row 3: Project Card */}
                  <div style={infoBoxStyle}>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>Project Card</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={projectName || 'Standalone Tab'}>
                      📁 {projectName || 'Standalone Tab'}
                    </div>
                    {projectClient && (
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                        Client: {projectClient}
                      </div>
                    )}
                  </div>
                </div>
    
                {projectDescription && (
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--text-muted)',
                      background: 'var(--surface-1)',
                      border: '1px solid var(--border)',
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
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Dashboard Actions
                  </div>
    
                  {/* 1. Dashboard Edit */}
                  <button
                    type="button"
                    data-testid="right-sidebar-dashboard-edit-btn"
                    onClick={onOpenDashboardEdit || onOpenDashboardSettings}
                    style={actionBtnStyle('color-mix(in srgb, var(--warning) 16%, transparent)', 'color-mix(in srgb, var(--warning) 40%, transparent)')}
                  >
                    <span style={{ fontSize: 20 }}>🎛️</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: 'var(--warning)' }}>
                        Dashboard Edit: Cards & Rules
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.3 }}>
                        Manage visible cards, chat feeds, rule overrides, and alert settings
                      </div>
                    </div>
                  </button>
    
                </div>
              ) : locked ? (
                <SuiteLocked suiteName={suitePower?.suiteName ?? 'This'} onAddPower={onOpenAddPower} />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Available Actions
                  </div>
    
                  <SuiteViewButtons suiteId={platformControl?.platform} views={platformControl?.views} actionBtnStyle={actionBtnStyle} />
                  {platformControl && (
                    <button
                      type="button"
                      onClick={platformControl.onClick}
                      data-testid="right-sidebar-platform-control-btn"
                      style={actionBtnStyle('color-mix(in srgb, var(--info) 16%, transparent)', 'color-mix(in srgb, var(--info) 40%, transparent)')}
                    >
                      <span style={{ fontSize: 20 }}>🎛️</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 650, fontSize: 13, color: 'var(--info)' }}>
                          {platformControl.label}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.3 }}>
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
                    style={actionBtnStyle('color-mix(in srgb, var(--info) 8%, transparent)', 'color-mix(in srgb, var(--info) 25%, transparent)')}
                  >
                    <span style={{ fontSize: 20 }}>🔌</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: 'var(--info)' }}>
                        All APIs & Endpoints
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.3 }}>
                        Inspect live endpoints, cURL syntax, headers & in-browser replay runner
                      </div>
                    </div>
                  </button>
    
                  {/* 3. All Caches & Storage Values Button */}
                  <button
                    type="button"
                    data-testid="right-sidebar-all-caches-btn"
                    onClick={() => triggerTabObservability('storage')}
                    style={actionBtnStyle('color-mix(in srgb, var(--accent) 8%, transparent)', 'color-mix(in srgb, var(--accent) 25%, transparent)')}
                  >
                    <span style={{ fontSize: 20 }}>🍪</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: 'var(--accent-text)' }}>
                        All Caches & Storage Values
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.3 }}>
                        Live cookie flags, local storage tokens, and access frequency hit counters
                      </div>
                    </div>
                  </button>
    
                  {/* 4. Current Tab Observability & Security Button */}
                  <button
                    type="button"
                    data-testid="right-sidebar-tab-security-btn"
                    onClick={() => triggerTabObservability('security')}
                    style={actionBtnStyle('color-mix(in srgb, var(--success) 8%, transparent)', 'color-mix(in srgb, var(--success) 25%, transparent)')}
                  >
                    <span style={{ fontSize: 20 }}>📡</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: 'var(--success)' }}>
                        Current Tab Observability & Security
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.3 }}>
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
