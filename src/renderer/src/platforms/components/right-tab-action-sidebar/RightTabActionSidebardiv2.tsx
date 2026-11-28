import React from 'react'; import { XomniLogo } from '../../../components/XomniLogo'
import { SuiteViewButtons } from './SuiteViewButtons'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'
import { AgentActionButtons } from './AgentActionButtons'
import { DomainInfo } from '../../../components/browser/nav-mode'
import { SuiteLocked } from '../../../components/SuiteLocked'
export function RightTabActionSidebardiv2({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element | null {
  const { locked, suitePower, onOpenAddPower, currentUrl, activeTabTitle, platformControl, companyName, profileName, projectName, projectClient, projectDescription, platform, connectionStatus, cardType, agentModel, agentWriteEnabled, isDashboard, onOpenDashboardSettings, onOpenDashboardEdit, activeView, triggerTabObservability, domain, platformLabel, platformIcon, resolvedAgentTitle, resolvedShortModel } = c
  return (
    <>
        <div
          className="s-3672a343"
        >
          {activeView === 'agent' ? (
            /* =======================================================
               PANEL 2: CURRENT AGENT INFORMATION & SPLIT VIEW CONTROL
               ======================================================= */
            <div
              className="s-89dbb6c2"
            >
              {/* Agent Identity Card */}
              <div
                className="u-s1 u-bd s-37115f59"
              >
                {/* Header Row: Label & Status */}
                <div className="s-5c527fc2">
                  <span className="u-muted s-fbe1613d">
                    Current Agent
                  </span>
                  <span
                    className={['u-dyn-bd', (agentWriteEnabled ? 'u-ok' : 'u-muted'), (agentWriteEnabled ? 'u-wash-ok' : 'u-s2')].filter(Boolean).join(' ')} style={{ fontSize: 10, '--dyn-bd': `1px solid ${agentWriteEnabled ? 'color-mix(in srgb, var(--success) 25%, transparent)' : 'var(--border)'}`, padding: '2px 8px', borderRadius: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <span>●</span> {agentWriteEnabled ? 'Write Enabled' : 'Read Monitored'}
                  </span>
                </div>
                {/* Title & Agent Tagline */}
                <div>
                  <div
                    className="u-text s-ca433d26"
                  >
                    <XomniLogo size={18} />
                    <span>{resolvedAgentTitle}</span>
                  </div>
                  <div className="u-muted s-b08fff7d">
                    Autonomous AI agent managing and synthesizing {platformLabel} channels, communications, and responses.
                  </div>
                </div>
                {/* Context Details Grid */}
                <div className="s-620e22a4">
                  {/* Project Card */}
                  <div className="rt-info-box">
                    <div className="u-muted s-dd876c97">Associated Project Card</div>
                    <div className="u-accent s-9519366e">
                      📁 {projectName || 'Standalone Card'}
                    </div>
                    {projectClient && (
                      <div className="u-muted s-ec2c1fe4">
                        Client: {projectClient}
                      </div>
                    )}
                  </div>
                  {/* Company & Model Grid */}
                  <div className="s-94d3d3aa">
                    <div className="rt-info-box">
                      <div className="u-muted s-dd876c97">Working Space Scope</div>
                      <div className="u-sec s-ce3433da">
                        🏢 {companyName || 'Default Working Space'}
                      </div>
                    </div>
    
                    <div className="rt-info-box">
                      <div className="u-muted s-dd876c97">AI Model</div>
                      <div className="u-info s-ce3433da" title={agentModel || 'Nemotron 3.5'}>
                        🧠 {resolvedShortModel}
                      </div>
                    </div>
                  </div>
    
                  <DomainInfo />
                  {locked ? (
                    <div className="s-dffc4db2">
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
                className="u-s1 u-bd s-37115f59"
              >
                {/* Header Row: Label & Status */}
                <div className="s-5c527fc2">
                  <span className="u-muted s-fbe1613d">
                    Active Tab
                  </span>
                  <span
                    className="u-ok u-wash-ok u-bd-ok-soft s-18c9abec"
                  >
                    <span>●</span> {connectionStatus || 'Connected'}
                  </span>
                </div>
    
                {/* Title & URL */}
                <div>
                  <div
                    className="u-text s-e56cd3c7"
                    title={activeTabTitle || domain || 'Browser Tab'}
                  >
                    {activeTabTitle || domain || 'Browser Tab'}
                  </div>
                  {currentUrl && (
                    <div
                      className="u-muted u-s2 s-cf6d1787"
                      title={currentUrl}
                    >
                      {currentUrl}
                    </div>
                  )}
                </div>
    
                {/* Context Details Grid */}
                <div className="s-d23c7c8d">
                  {/* Row 1: Company Scope and Card / App Type */}
                  <div className="s-94d3d3aa">
                    <div className="rt-info-box">
                      <div className="u-muted s-dd876c97">Working Space Scope</div>
                      <div className="u-sec s-ce3433da">
                        🏢 {companyName || 'Default Working Space'}
                      </div>
                    </div>
    
                    <div className="rt-info-box">
                      <div className="u-muted s-dd876c97">Card / App Type</div>
                      <div className="u-sec s-ce3433da">
                        {platform ? <>{platformIcon} {platform.toUpperCase()}</> : `🌐 ${cardType || 'Web Tab'}`}
                      </div>
                    </div>
                  </div>
    
                  {/* Row 2: Profile Identity */}
                  <div className="rt-info-box">
                    <div className="u-muted s-dd876c97">Profile Identity</div>
                    <div
                      className="u-sec s-46148f6d"
                      title={profileName || 'Active Profile'}
                    >
                      <span className="s-b62856e7">👤</span>
                      <span className="s-b40cf780">
                        {profileName || 'Active Profile'}
                      </span>
                    </div>
                  </div>
    
                  <DomainInfo />
                  {/* Row 3: Project Card */}
                  <div className="rt-info-box">
                    <div className="u-muted s-dd876c97">Project Card</div>
                    <div className="u-sec s-ce3433da" title={projectName || 'Standalone Tab'}>
                      📁 {projectName || 'Standalone Tab'}
                    </div>
                    {projectClient && (
                      <div className="u-muted s-1759175a">
                        Client: {projectClient}
                      </div>
                    )}
                  </div>
                </div>
    
                {projectDescription && (
                  <div
                    className="u-muted u-s1 u-bd s-43eec8e6"
                  >
                    {projectDescription}
                  </div>
                )}
              </div>
    
              {/* Available Actions Section */}
              {isDashboard ? (
                <div className="s-90543b1c">
                  <div className="u-muted s-db1a95e9">
                    Dashboard Actions
                  </div>
    
                  {/* 1. Dashboard Edit */}
                  <button
                    type="button"
                    data-testid="right-sidebar-dashboard-edit-btn"
                    onClick={onOpenDashboardEdit || onOpenDashboardSettings}
                    className="rt-action-btn is-warn-strong"
                  >
                    <span className="s-b39dc149">🎛️</span>
                    <div className="s-8b4ab7f0">
                      <div className="u-warn s-e02ab8de">
                        Dashboard Edit: Cards & Rules
                      </div>
                      <div className="u-muted s-fdd6e934">
                        Manage visible cards, chat feeds, rule overrides, and alert settings
                      </div>
                    </div>
                  </button>
    
                </div>
              ) : locked ? (
                <SuiteLocked suiteName={suitePower?.suiteName ?? 'This'} onAddPower={onOpenAddPower} />
              ) : (
                <div className="s-90543b1c">
                  <div className="u-muted s-db1a95e9">
                    Available Actions
                  </div>
    
                  <SuiteViewButtons suiteId={platformControl?.platform} views={platformControl?.views} />
                  {platformControl && (
                    <button
                      type="button"
                      onClick={platformControl.onClick}
                      data-testid="right-sidebar-platform-control-btn"
                      className="rt-action-btn is-info-strong"
                    >
                      <span className="s-b39dc149">🎛️</span>
                      <div className="s-8b4ab7f0">
                        <div className="u-info s-e02ab8de">
                          {platformControl.label}
                        </div>
                        <div className="u-muted s-fdd6e934">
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
                    className="rt-action-btn is-info"
                  >
                    <span className="s-b39dc149">🔌</span>
                    <div className="s-8b4ab7f0">
                      <div className="u-info s-e02ab8de">
                        All APIs & Endpoints
                      </div>
                      <div className="u-muted s-fdd6e934">
                        Inspect live endpoints, cURL syntax, headers & in-browser replay runner
                      </div>
                    </div>
                  </button>
    
                  {/* 3. All Caches & Storage Values Button */}
                  <button
                    type="button"
                    data-testid="right-sidebar-all-caches-btn"
                    onClick={() => triggerTabObservability('storage')}
                    className="rt-action-btn is-accent"
                  >
                    <span className="s-b39dc149">🍪</span>
                    <div className="s-8b4ab7f0">
                      <div className="u-accent s-e02ab8de">
                        All Caches & Storage Values
                      </div>
                      <div className="u-muted s-fdd6e934">
                        Live cookie flags, local storage tokens, and access frequency hit counters
                      </div>
                    </div>
                  </button>
    
                  {/* 4. Current Tab Observability & Security Button */}
                  <button
                    type="button"
                    data-testid="right-sidebar-tab-security-btn"
                    onClick={() => triggerTabObservability('security')}
                    className="rt-action-btn is-ok"
                  >
                    <span className="s-b39dc149">📡</span>
                    <div className="s-8b4ab7f0">
                      <div className="u-ok s-e02ab8de">
                        Current Tab Observability & Security
                      </div>
                      <div className="u-muted s-fdd6e934">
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
