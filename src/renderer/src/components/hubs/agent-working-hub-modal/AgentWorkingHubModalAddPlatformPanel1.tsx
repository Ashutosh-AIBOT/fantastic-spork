import React from 'react'
import type { AgentWorkingHubModalCtx } from './useAgentWorkingHubModal'
import { StageBox } from './parts'

export function AgentWorkingHubModalAddPlatformPanel1({ c }: { c: AgentWorkingHubModalCtx }): React.JSX.Element | null {
  const { onClose, projectName, projectClient, agentModel, chatFilterType, setChatFilterType, dashFilterType, setDashFilterType, searchQuery, setSearchQuery, expandedLogId, setExpandedLogId, isDashboard, effectiveAgentName, filteredChatLogs, filteredDashboardLogs, chatFilters, dashFilters } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agent-working-hub-title"
          style={{
            width: 'min(1280px, 96vw)',
            height: 'min(88vh, 800px)',
            maxHeight: 'min(88vh, 800px)',
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            color: 'var(--text)',
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            boxShadow: 'var(--shadow-lg)',
            userSelect: 'none'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Header */}
          <header
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 24px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface-2, var(--surface-1))'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: 'color-mix(in srgb, var(--warning) 15%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--warning) 30%, transparent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20
                }}
              >
                <span>⚡</span>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h2
                    id="agent-working-hub-title"
                    style={{ margin: 0, fontSize: 17, fontWeight: 600, color: 'var(--text)' }}
                  >
                    {isDashboard ? 'Dashboard Ingestion & Card Generation Audit Trail' : 'Agent Working & Execution Audit Trail'}
                  </h2>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 650,
                      color: 'var(--success)',
                      background: 'color-mix(in srgb, var(--success) 12%, transparent)',
                      border: '1px solid color-mix(in srgb, var(--success) 25%, transparent)',
                      padding: '2px 8px',
                      borderRadius: 4,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5
                    }}
                  >
                    <span>●</span> Live Agent Audit
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 650,
                      color: isDashboard ? 'var(--warning)' : 'var(--info)',
                      background: isDashboard ? 'color-mix(in srgb, var(--warning) 15%, transparent)' : 'color-mix(in srgb, var(--info) 15%, transparent)',
                      border: `1px solid ${isDashboard ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--info) 30%, transparent)'}`,
                      padding: '2px 8px',
                      borderRadius: 4
                    }}
                  >
                    {effectiveAgentName} • {agentModel}
                  </span>
                </div>
                <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                  Project: <strong style={{ color: 'var(--text)' }}>{projectName}</strong>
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
                style={{
                  fontSize: 13,
                  padding: '6px 14px',
                  borderRadius: 8,
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontWeight: 500
                }}
              >
                ✕ Close
              </button>
            </div>
          </header>
    
          {/* 2-Column Main Workspace */}
          <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {/* Left Filter Rail */}
            <aside
              style={{
                width: 270,
                borderRight: '1px solid var(--border)',
                background: 'var(--surface, var(--surface-1))',
                padding: '16px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                overflowY: 'auto'
              }}
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search triggers or replies..."
                style={{
                  width: '100%',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '7px 10px',
                  fontSize: 12,
                  color: 'var(--text)',
                  outline: 'none'
                }}
              />
    
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 650,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  padding: '6px 8px 2px'
                }}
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
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: isSelected ? 'color-mix(in srgb, var(--warning) 18%, transparent)' : 'transparent',
                        color: isSelected ? 'var(--warning)' : 'var(--text-secondary)',
                        border: isSelected ? '1px solid color-mix(in srgb, var(--warning) 35%, transparent)' : '1px solid transparent',
                        cursor: 'pointer',
                        fontSize: 12.5,
                        fontWeight: isSelected ? 600 : 400,
                        textAlign: 'left',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>{f.icon}</span>
                        <span>{f.label}</span>
                      </div>
                      <span style={{ fontSize: 10.5, color: isSelected ? 'var(--warning)' : 'var(--text-muted)', background: 'var(--surface-2)', padding: '2px 6px', borderRadius: 4 }}>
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
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: isSelected ? 'color-mix(in srgb, var(--info) 18%, transparent)' : 'transparent',
                        color: isSelected ? 'var(--info)' : 'var(--text-secondary)',
                        border: isSelected ? '1px solid color-mix(in srgb, var(--info) 35%, transparent)' : '1px solid transparent',
                        cursor: 'pointer',
                        fontSize: 12.5,
                        fontWeight: isSelected ? 600 : 400,
                        textAlign: 'left',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>{f.icon}</span>
                        <span>{f.label}</span>
                      </div>
                      <span style={{ fontSize: 10.5, color: isSelected ? 'var(--info)' : 'var(--text-muted)', background: 'var(--surface-2)', padding: '2px 6px', borderRadius: 4 }}>
                        {f.count}
                      </span>
                    </button>
                  )
                })
              )}
            </aside>
    
            {/* Right Area */}
            <main
              style={{
                flex: 1,
                padding: '20px 24px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                background: 'var(--bg-page, var(--bg))'
              }}
            >
              {isDashboard ? (
                filteredDashboardLogs.length === 0 ? (
                  <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No dashboard ingestion logs match the current filter.
                  </div>
                ) : (
                  filteredDashboardLogs.map((log) => {
                    const isExpanded = expandedLogId === log.id
                    return (
                      <div
                        key={log.id}
                        data-testid={`dashboard-execution-log-card-${log.id}`}
                        style={{
                          background: 'var(--surface-1)',
                          border: '1px solid var(--border)',
                          borderRadius: 12,
                          padding: '18px 20px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 14
                        }}
                      >
                        {/* Log Header */}
                        <div
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 700,
                                padding: '3px 8px',
                                borderRadius: 4,
                                background: 'color-mix(in srgb, var(--warning) 15%, transparent)',
                                color: 'var(--warning)',
                                border: '1px solid color-mix(in srgb, var(--warning) 30%, transparent)'
                              }}
                            >
                              📊 {log.trigger}
                            </span>
                            <span style={{ fontSize: 13, fontWeight: 650, color: 'var(--text)' }}>
                              Target: {log.cardKey.toUpperCase()}
                            </span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {log.totalMessagesScraped} msgs scraped across {log.scrapedPlatforms.length} platforms
                            </span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>• {log.timestamp}</span>
                          </div>
    
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 10.5, fontWeight: 650, color: 'var(--success)', background: 'color-mix(in srgb, var(--success) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--success) 25%, transparent)', padding: '2px 8px', borderRadius: 4 }}>
                              ✓ {log.computedOutput.status.toUpperCase()}
                            </span>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{isExpanded ? '▲' : '▼'}</span>
                          </div>
                        </div>
    
                        {/* 4-Stage Breakdown */}
                        {isExpanded && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                            <StageBox title="Stage 1: Scraped Sources & Lookback Limits">
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {log.scrapedPlatforms.map((p, idx) => (
                                  <span key={idx} style={{ fontSize: 11, background: 'var(--surface-2)', border: '1px solid var(--border)', padding: '3px 8px', borderRadius: 4, color: 'var(--text-secondary)' }}>
                                    🌐 {p.platform}: {p.count} msgs ({p.channels.join(', ')})
                                  </span>
                                ))}
                                <span style={{ fontSize: 11, color: 'var(--text-muted)', padding: '3px 6px' }}>Lookback: Last {log.lookbackHours}h</span>
                              </div>
                            </StageBox>
    
                            <StageBox title={`Stage 2: Filtered Raw Ingestion per Channel (${log.ingestedMessages.length} sample items)`} titleColor="var(--accent-label)">
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {log.ingestedMessages.map((msg, i) => (
                                  <div key={i} style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '4px 8px', background: 'var(--surface-2)', borderRadius: 4, display: 'flex', justifyContent: 'space-between' }}>
                                    <span><strong style={{ color: 'var(--text-secondary)' }}>[{msg.platform || 'Slack'}] {msg.user}:</strong> &ldquo;{msg.text}&rdquo;</span>
                                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{msg.time}</span>
                                  </div>
                                ))}
                              </div>
                            </StageBox>
    
                            <StageBox title="Stage 3: Card-Specific Analysis Prompts Dispatched" titleColor="var(--warning)" badge={`Persona: ${log.personaLabel}`}>
                              <pre style={{ margin: 0, fontSize: 11, color: 'var(--accent-label)', background: 'var(--bg)', padding: '8px 10px', borderRadius: 6, fontFamily: 'monospace', whiteSpace: 'pre-wrap', maxHeight: 120, overflowY: 'auto' }}>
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
                              <div style={{ fontSize: 12.5, color: 'var(--text)', marginBottom: 6 }}>{log.computedOutput.summary}</div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                {log.computedOutput.extractedItems.map((item, idx) => (
                                  <div key={idx} style={{ fontSize: 11.5, color: 'var(--success)' }}>• {item}</div>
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
                  <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No execution logs match the current filter.
                  </div>
                ) : (
                  filteredChatLogs.map((log) => {
                    const isExpanded = expandedLogId === log.id
                    return (
                      <div
                        key={log.id}
                        data-testid={`execution-log-card-${log.id}`}
                        style={{
                          background: 'var(--surface-1)',
                          border: '1px solid var(--border)',
                          borderRadius: 12,
                          padding: '18px 20px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 14
                        }}
                      >
                        <div
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 700,
                                padding: '3px 8px',
                                borderRadius: 4,
                                background: log.triggerType === 'auto_reply' ? 'color-mix(in srgb, var(--warning) 15%, transparent)' : 'color-mix(in srgb, var(--info) 15%, transparent)',
                                color: log.triggerType === 'auto_reply' ? 'var(--warning)' : 'var(--info)',
                                border: `1px solid ${log.triggerType === 'auto_reply' ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--info) 30%, transparent)'}`
                              }}
                            >
                              {log.triggerType === 'auto_reply' ? '⚡ Real-Time Auto-Reply' : '👤 Manual Dispatch'}
                            </span>
                            <span style={{ fontSize: 13, fontWeight: 650, color: 'var(--text)' }}>{log.channelName}</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>by {log.sender}</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>• {log.timestamp}</span>
                          </div>
    
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 10.5, fontWeight: 650, color: 'var(--success)', background: 'color-mix(in srgb, var(--success) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--success) 25%, transparent)', padding: '2px 8px', borderRadius: 4 }}>
                              ✓ Delivered
                            </span>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{isExpanded ? '▲' : '▼'}</span>
                          </div>
                        </div>
    
                        {isExpanded && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                            <StageBox title="Stage 1: Inbound Client Message" badge={`(${log.channelType.toUpperCase()})`}>
                              <div style={{ fontSize: 12.5, color: 'var(--text)', lineHeight: 1.4 }}>&ldquo;{log.inboundText}&rdquo;</div>
                            </StageBox>
    
                            <StageBox title={`Stage 2: Context Factors & Messages Ingested (${log.ingestedMessages.length} msgs)`} titleColor="var(--accent-label)">
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                                {log.contextFactors.map((f, idx) => (
                                  <span key={idx} style={{ fontSize: 10.5, color: 'var(--text-secondary)', background: 'var(--surface-2)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)' }}>
                                    🎯 {f}
                                  </span>
                                ))}
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {log.ingestedMessages.map((msg, i) => (
                                  <div key={i} style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '4px 8px', background: 'var(--surface-2)', borderRadius: 4, display: 'flex', justifyContent: 'space-between' }}>
                                    <span><strong style={{ color: 'var(--text-secondary)' }}>{msg.user}:</strong> &ldquo;{msg.text}&rdquo;</span>
                                    {msg.reason && <span style={{ fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic' }}>{msg.reason}</span>}
                                  </div>
                                ))}
                              </div>
                            </StageBox>
    
                            <StageBox title="Stage 3: Combined Dispatched Prompt" titleColor="var(--warning)" badge={`Model: ${log.model} • Persona: ${log.personaLabel}`}>
                              <pre style={{ margin: 0, fontSize: 11, color: 'var(--accent-label)', background: 'var(--bg)', padding: '8px 10px', borderRadius: 6, fontFamily: 'monospace', whiteSpace: 'pre-wrap', maxHeight: 120, overflowY: 'auto' }}>
                                {log.combinedPrompt}
                              </pre>
                            </StageBox>
    
                            <StageBox title="Stage 4: Agent Response Sent" titleColor="var(--success)" bg="color-mix(in srgb, var(--success) 5%, transparent)" border="color-mix(in srgb, var(--success) 20%, transparent)" badge={`• Delivered to ${log.channelName}`}>
                              <div style={{ fontSize: 12.5, color: 'var(--text)', lineHeight: 1.4 }}>&ldquo;{log.agentReply}&rdquo;</div>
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
