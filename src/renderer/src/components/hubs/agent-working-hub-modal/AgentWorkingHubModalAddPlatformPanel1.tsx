import React from 'react'
import type { AgentWorkingHubModalCtx } from './useAgentWorkingHubModal'
import { StageBox } from './parts'

export function AgentWorkingHubModalAddPlatformPanel1({ c }: { c: AgentWorkingHubModalCtx }): React.JSX.Element | null {
  const { onClose, projectName, projectClient, agentModel, chatFilterType, setChatFilterType, dashFilterType, setDashFilterType, searchQuery, setSearchQuery, expandedLogId, setExpandedLogId, isDashboard, effectiveAgentName, filteredChatLogs, filteredDashboardLogs, chatFilters, dashFilters } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel u-text u-bg u-bd u-sh-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agent-working-hub-title"
          style={{ width: 'min(1280px, 96vw)', height: 'min(88vh, 800px)', maxHeight: 'min(88vh, 800px)', padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 12, userSelect: 'none' }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Header */}
          <header
            className="u-bb u-dyn-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', '--dyn-bg': 'var(--surface-2, var(--surface-1))' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                className="u-wash-warn u-bd-warn-soft" style={{ width: 40, height: 40, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}
              >
                <span>⚡</span>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h2
                    id="agent-working-hub-title"
                    className="u-text" style={{ margin: 0, fontSize: 17, fontWeight: 600 }}
                  >
                    {isDashboard ? 'Dashboard Ingestion & Card Generation Audit Trail' : 'Agent Working & Execution Audit Trail'}
                  </h2>
                  <span
                    className="u-ok u-wash-ok u-bd-ok-soft" style={{ fontSize: 11, fontWeight: 650, padding: '2px 8px', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 5 }}
                  >
                    <span>●</span> Live Agent Audit
                  </span>
                  <span
                    className={['u-dyn-bd', (isDashboard ? 'u-warn' : 'u-info'), (isDashboard ? 'u-wash-warn' : 'u-wash-info')].filter(Boolean).join(' ')} style={{ fontSize: 11, fontWeight: 650, '--dyn-bd': `1px solid ${isDashboard ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--info) 30%, transparent)'}`, padding: '2px 8px', borderRadius: 4 }}
                  >
                    {effectiveAgentName} • {agentModel}
                  </span>
                </div>
                <p className="u-muted" style={{ margin: '3px 0 0', fontSize: 12 }}>
                  Project: <strong className="u-text">{projectName}</strong>
                  {projectClient ? ` • Client: ${projectClient}` : ''} • Detailed decision breakdown for every reply and message ingested
                </p>
              </div>
            </div>
    
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Working Hub"
                title="Close Working Hub"
                className="u-clear u-bd u-muted" style={{ fontSize: 13, padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontWeight: 500 }}
              >
                ✕ Close
              </button>
            </div>
          </header>
    
          {/* 2-Column Main Workspace */}
          <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {/* Left Filter Rail */}
            <aside
              className="u-br u-s1" style={{ width: 270, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto' }}
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search triggers or replies..."
                className="u-bg u-bd u-text" style={{ width: '100%', borderRadius: 8, padding: '7px 10px', fontSize: 12, outline: 'none' }}
              />
    
              <div
                className="u-muted" style={{ fontSize: 11, fontWeight: 650, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '6px 8px 2px' }}
              >
                {isDashboard ? 'Analytical Categories' : 'Execution Categories'}
              </div>
    
              {isDashboard ? (
                dashFilters.map((f) => {
                  const isSelected = dashFilterType === f.key
                  return (
                    <button
                      key={f.key}
                      type="button"
                      data-testid={`filter-${f.key}`}
                      onClick={() => setDashFilterType(f.key)}
                      className={['u-dyn-bd', (isSelected ? 'u-wash-warn' : 'u-clear'), (isSelected ? 'u-warn' : 'u-sec')].filter(Boolean).join(' ')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, '--dyn-bd': isSelected ? '1px solid color-mix(in srgb, var(--warning) 35%, transparent)' : '1px solid transparent', cursor: 'pointer', fontSize: 12.5, fontWeight: isSelected ? 600 : 400, textAlign: 'left', transition: 'all 0.15s ease' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>{f.icon}</span>
                        <span>{f.label}</span>
                      </div>
                      <span className={['u-s2', (isSelected ? 'u-warn' : 'u-muted')].filter(Boolean).join(' ')} style={{ fontSize: 10.5, padding: '2px 6px', borderRadius: 4 }}>
                        {f.count}
                      </span>
                    </button>
                  )
                })
              ) : (
                chatFilters.map((f) => {
                  const isSelected = chatFilterType === f.key
                  return (
                    <button
                      key={f.key}
                      type="button"
                      data-testid={`filter-${f.key}`}
                      onClick={() => setChatFilterType(f.key)}
                      className={['u-dyn-bd', (isSelected ? 'u-wash-info' : 'u-clear'), (isSelected ? 'u-info' : 'u-sec')].filter(Boolean).join(' ')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, '--dyn-bd': isSelected ? '1px solid color-mix(in srgb, var(--info) 35%, transparent)' : '1px solid transparent', cursor: 'pointer', fontSize: 12.5, fontWeight: isSelected ? 600 : 400, textAlign: 'left', transition: 'all 0.15s ease' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>{f.icon}</span>
                        <span>{f.label}</span>
                      </div>
                      <span className={['u-s2', (isSelected ? 'u-info' : 'u-muted')].filter(Boolean).join(' ')} style={{ fontSize: 10.5, padding: '2px 6px', borderRadius: 4 }}>
                        {f.count}
                      </span>
                    </button>
                  )
                })
              )}
            </aside>
    
            {/* Right Area */}
            <main
              className="u-bg" style={{ flex: 1, padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              {isDashboard ? (
                filteredDashboardLogs.length === 0 ? (
                  <div className="u-muted" style={{ padding: '60px 0', textAlign: 'center', fontSize: 13 }}>
                    No dashboard ingestion logs match the current filter.
                  </div>
                ) : (
                  filteredDashboardLogs.map((log) => {
                    const isExpanded = expandedLogId === log.id
                    return (
                      <div
                        key={log.id}
                        data-testid={`dashboard-execution-log-card-${log.id}`}
                        className="u-s1 u-bd" style={{ borderRadius: 12, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}
                      >
                        {/* Log Header */}
                        <div
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <span
                              className="u-wash-warn u-warn u-bd-warn-soft" style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 8px', borderRadius: 4 }}
                            >
                              📊 {log.trigger}
                            </span>
                            <span className="u-text" style={{ fontSize: 13, fontWeight: 650 }}>
                              Target: {log.cardKey.toUpperCase()}
                            </span>
                            <span className="u-muted" style={{ fontSize: 11 }}>
                              {log.totalMessagesScraped} msgs scraped across {log.scrapedPlatforms.length} platforms
                            </span>
                            <span className="u-muted" style={{ fontSize: 11 }}>• {log.timestamp}</span>
                          </div>
    
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className="u-ok u-wash-ok u-bd-ok-soft" style={{ fontSize: 10.5, fontWeight: 650, padding: '2px 8px', borderRadius: 4 }}>
                              ✓ {log.computedOutput.status.toUpperCase()}
                            </span>
                            <span className="u-muted" style={{ fontSize: 12 }}>{isExpanded ? '▲' : '▼'}</span>
                          </div>
                        </div>
    
                        {/* 4-Stage Breakdown */}
                        {isExpanded && (
                          <div className="u-bt" style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6, paddingTop: 12 }}>
                            <StageBox title="Stage 1: Scraped Sources & Lookback Limits">
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {log.scrapedPlatforms.map((p, idx) => (
                                  <span key={idx} className="u-s2 u-bd u-sec" style={{ fontSize: 11, padding: '3px 8px', borderRadius: 4 }}>
                                    🌐 {p.platform}: {p.count} msgs ({p.channels.join(', ')})
                                  </span>
                                ))}
                                <span className="u-muted" style={{ fontSize: 11, padding: '3px 6px' }}>Lookback: Last {log.lookbackHours}h</span>
                              </div>
                            </StageBox>
    
                            <StageBox title={`Stage 2: Filtered Raw Ingestion per Channel (${log.ingestedMessages.length} sample items)`} titleColor="var(--accent-text)">
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {log.ingestedMessages.map((msg, i) => (
                                  <div key={i} className="u-muted u-s2" style={{ fontSize: 11.5, padding: '4px 8px', borderRadius: 4, display: 'flex', justifyContent: 'space-between' }}>
                                    <span><strong className="u-sec">[{msg.platform || 'Slack'}] {msg.user}:</strong> &ldquo;{msg.text}&rdquo;</span>
                                    <span className="u-muted" style={{ fontSize: 10 }}>{msg.time}</span>
                                  </div>
                                ))}
                              </div>
                            </StageBox>
    
                            <StageBox title="Stage 3: Card-Specific Analysis Prompts Dispatched" titleColor="var(--warning)" badge={`Persona: ${log.personaLabel}`}>
                              <pre className="u-accent u-bg" style={{ margin: 0, fontSize: 11, padding: '8px 10px', borderRadius: 6, fontFamily: 'monospace', whiteSpace: 'pre-wrap', maxHeight: 120, overflowY: 'auto' }}>
                                {log.dispatchedPrompt}
                              </pre>
                            </StageBox>
    
                            <StageBox
                              title="Stage 4: Computed Dashboard Output & Extracted Items"
                              titleColor="var(--success)"
                              bg="color-mix(in srgb, var(--success) 5%, transparent)"
                              border="color-mix(in srgb, var(--success) 20%, transparent)"
                              badge={log.computedOutput.urgencyScore ? `⚠️ ${log.computedOutput.urgencyScore}` : undefined}
                            >
                              <div className="u-text" style={{ fontSize: 12.5, marginBottom: 6 }}>{log.computedOutput.summary}</div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                {log.computedOutput.extractedItems.map((item, idx) => (
                                  <div key={idx} className="u-ok" style={{ fontSize: 11.5 }}>• {item}</div>
                                ))}
                              </div>
                            </StageBox>
                          </div>
                        )}
                      </div>
                    )
                  })
                )
              ) : (
                filteredChatLogs.length === 0 ? (
                  <div className="u-muted" style={{ padding: '60px 0', textAlign: 'center', fontSize: 13 }}>
                    No execution logs match the current filter.
                  </div>
                ) : (
                  filteredChatLogs.map((log) => {
                    const isExpanded = expandedLogId === log.id
                    return (
                      <div
                        key={log.id}
                        data-testid={`execution-log-card-${log.id}`}
                        className="u-s1 u-bd" style={{ borderRadius: 12, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}
                      >
                        <div
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <span
                              className={['u-dyn-bd', (log.triggerType === 'auto_reply' ? 'u-wash-warn' : 'u-wash-info'), (log.triggerType === 'auto_reply' ? 'u-warn' : 'u-info')].filter(Boolean).join(' ')} style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 8px', borderRadius: 4, '--dyn-bd': `1px solid ${log.triggerType === 'auto_reply' ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--info) 30%, transparent)'}` }}
                            >
                              {log.triggerType === 'auto_reply' ? '⚡ Real-Time Auto-Reply' : '👤 Manual Dispatch'}
                            </span>
                            <span className="u-text" style={{ fontSize: 13, fontWeight: 650 }}>{log.channelName}</span>
                            <span className="u-muted" style={{ fontSize: 11 }}>by {log.sender}</span>
                            <span className="u-muted" style={{ fontSize: 11 }}>• {log.timestamp}</span>
                          </div>
    
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className="u-ok u-wash-ok u-bd-ok-soft" style={{ fontSize: 10.5, fontWeight: 650, padding: '2px 8px', borderRadius: 4 }}>
                              ✓ Delivered
                            </span>
                            <span className="u-muted" style={{ fontSize: 12 }}>{isExpanded ? '▲' : '▼'}</span>
                          </div>
                        </div>
    
                        {isExpanded && (
                          <div className="u-bt" style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6, paddingTop: 12 }}>
                            <StageBox title="Stage 1: Inbound Client Message" badge={`(${log.channelType.toUpperCase()})`}>
                              <div className="u-text" style={{ fontSize: 12.5, lineHeight: 1.4 }}>&ldquo;{log.inboundText}&rdquo;</div>
                            </StageBox>
    
                            <StageBox title={`Stage 2: Context Factors & Messages Ingested (${log.ingestedMessages.length} msgs)`} titleColor="var(--accent-text)">
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                                {log.contextFactors.map((f, idx) => (
                                  <span key={idx} className="u-sec u-s2 u-bd" style={{ fontSize: 10.5, padding: '2px 8px', borderRadius: 4 }}>
                                    🎯 {f}
                                  </span>
                                ))}
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {log.ingestedMessages.map((msg, i) => (
                                  <div key={i} className="u-muted u-s2" style={{ fontSize: 11.5, padding: '4px 8px', borderRadius: 4, display: 'flex', justifyContent: 'space-between' }}>
                                    <span><strong className="u-sec">{msg.user}:</strong> &ldquo;{msg.text}&rdquo;</span>
                                    {msg.reason && <span className="u-muted" style={{ fontSize: 10, fontStyle: 'italic' }}>{msg.reason}</span>}
                                  </div>
                                ))}
                              </div>
                            </StageBox>
    
                            <StageBox title="Stage 3: Combined Dispatched Prompt" titleColor="var(--warning)" badge={`Model: ${log.model} • Persona: ${log.personaLabel}`}>
                              <pre className="u-accent u-bg" style={{ margin: 0, fontSize: 11, padding: '8px 10px', borderRadius: 6, fontFamily: 'monospace', whiteSpace: 'pre-wrap', maxHeight: 120, overflowY: 'auto' }}>
                                {log.combinedPrompt}
                              </pre>
                            </StageBox>
    
                            <StageBox title="Stage 4: Agent Response Sent" titleColor="var(--success)" bg="color-mix(in srgb, var(--success) 5%, transparent)" border="color-mix(in srgb, var(--success) 20%, transparent)" badge={`• Delivered to ${log.channelName}`}>
                              <div className="u-text" style={{ fontSize: 12.5, lineHeight: 1.4 }}>&ldquo;{log.agentReply}&rdquo;</div>
                            </StageBox>
                          </div>
                        )}
                      </div>
                    )
                  })
                )
              )}
            </main>
          </div>
        </div>
    </>
  )
}
