import React from 'react'
import type { AgentWorkingHubModalCtx } from './useAgentWorkingHubModal'
import { StageBox } from './parts'

export function AgentWorkingHubModalAddPlatformPanel1({ c }: { c: AgentWorkingHubModalCtx }): React.JSX.Element | null {
  const { onClose, projectName, projectClient, agentModel, chatFilterType, setChatFilterType, dashFilterType, setDashFilterType, searchQuery, setSearchQuery, expandedLogId, setExpandedLogId, isDashboard, effectiveAgentName, filteredChatLogs, filteredDashboardLogs, chatFilters, dashFilters } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel u-text u-bg u-bd u-sh-lg s-58da7320"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agent-working-hub-title"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Header */}
          <header
            className="u-bb u-dyn-bg s-4440212b"
          >
            <div className="s-442e685e">
              <div
                className="u-wash-warn u-bd-warn-soft s-889523f9"
              >
                <span>⚡</span>
              </div>
              <div>
                <div className="s-f265ed37">
                  <h2
                    id="agent-working-hub-title"
                    className="u-text s-77c79271"
                  >
                    {isDashboard ? 'Dashboard Ingestion & Card Generation Audit Trail' : 'Agent Working & Execution Audit Trail'}
                  </h2>
                  <span
                    className="u-ok u-wash-ok u-bd-ok-soft s-74a44ee4"
                  >
                    <span>●</span> Live Agent Audit
                  </span>
                  <span
                    className={['u-dyn-bd', (isDashboard ? 'u-warn' : 'u-info'), (isDashboard ? 'u-wash-warn' : 'u-wash-info')].filter(Boolean).join(' ')} style={{ fontSize: 11, fontWeight: 650, '--dyn-bd': `1px solid ${isDashboard ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--info) 30%, transparent)'}`, padding: '2px 8px', borderRadius: 4 }}
                  >
                    {effectiveAgentName} • {agentModel}
                  </span>
                </div>
                <p className="u-muted s-c9824e02">
                  Project: <strong className="u-text">{projectName}</strong>
                  {projectClient ? ` • Client: ${projectClient}` : ''} • Detailed decision breakdown for every reply and message ingested
                </p>
              </div>
            </div>
    
            <div className="s-f265ed37">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Working Hub"
                title="Close Working Hub"
                className="u-clear u-bd u-muted s-f62f3e8d"
              >
                ✕ Close
              </button>
            </div>
          </header>
    
          {/* 2-Column Main Workspace */}
          <div className="s-21d43fdd">
            {/* Left Filter Rail */}
            <aside
              className="u-br u-s1 s-62597984"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search triggers or replies..."
                className="u-bg u-bd u-text s-4a6c61aa"
              />
    
              <div
                className="u-muted s-4a141051"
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
                      <div className="s-ca8dfae5">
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
                      <div className="s-ca8dfae5">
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
              className="u-bg s-f965a972"
            >
              {isDashboard ? (
                filteredDashboardLogs.length === 0 ? (
                  <div className="u-muted s-d418e957">
                    No dashboard ingestion logs match the current filter.
                  </div>
                ) : (
                  filteredDashboardLogs.map((log) => {
                    const isExpanded = expandedLogId === log.id
                    return (
                      <div
                        key={log.id}
                        data-testid={`dashboard-execution-log-card-${log.id}`}
                        className="u-s1 u-bd s-9e1e58ae"
                      >
                        {/* Log Header */}
                        <div
                          className="s-ac22dd50"
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        >
                          <div className="s-892a0227">
                            <span
                              className="u-wash-warn u-warn u-bd-warn-soft s-d7bfb8a4"
                            >
                              📊 {log.trigger}
                            </span>
                            <span className="u-text s-fc34ba0b">
                              Target: {log.cardKey.toUpperCase()}
                            </span>
                            <span className="u-muted s-a1145300">
                              {log.totalMessagesScraped} msgs scraped across {log.scrapedPlatforms.length} platforms
                            </span>
                            <span className="u-muted s-a1145300">• {log.timestamp}</span>
                          </div>
    
                          <div className="s-ca8dfae5">
                            <span className="u-ok u-wash-ok u-bd-ok-soft s-7b23ad46">
                              ✓ {log.computedOutput.status.toUpperCase()}
                            </span>
                            <span className="u-muted s-11fcdc57">{isExpanded ? '▲' : '▼'}</span>
                          </div>
                        </div>
    
                        {/* 4-Stage Breakdown */}
                        {isExpanded && (
                          <div className="u-bt s-d0a11a1c">
                            <StageBox title="Stage 1: Scraped Sources & Lookback Limits">
                              <div className="s-aea80b72">
                                {log.scrapedPlatforms.map((p, idx) => (
                                  <span key={idx} className="u-s2 u-bd u-sec s-cd025cf1">
                                    🌐 {p.platform}: {p.count} msgs ({p.channels.join(', ')})
                                  </span>
                                ))}
                                <span className="u-muted s-9bc213c4">Lookback: Last {log.lookbackHours}h</span>
                              </div>
                            </StageBox>
    
                            <StageBox title={`Stage 2: Filtered Raw Ingestion per Channel (${log.ingestedMessages.length} sample items)`} titleColor="var(--accent-text)">
                              <div className="s-bc0172c7">
                                {log.ingestedMessages.map((msg, i) => (
                                  <div key={i} className="u-muted u-s2 s-a8852872">
                                    <span><strong className="u-sec">[{msg.platform || 'Slack'}] {msg.user}:</strong> &ldquo;{msg.text}&rdquo;</span>
                                    <span className="u-muted s-4355508a">{msg.time}</span>
                                  </div>
                                ))}
                              </div>
                            </StageBox>
    
                            <StageBox title="Stage 3: Card-Specific Analysis Prompts Dispatched" titleColor="var(--warning)" badge={`Persona: ${log.personaLabel}`}>
                              <pre className="u-accent u-bg s-c3a2927a">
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
                              <div className="u-text s-599aa009">{log.computedOutput.summary}</div>
                              <div className="s-9dc0a31d">
                                {log.computedOutput.extractedItems.map((item, idx) => (
                                  <div key={idx} className="u-ok s-957b2af2">• {item}</div>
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
                  <div className="u-muted s-d418e957">
                    No execution logs match the current filter.
                  </div>
                ) : (
                  filteredChatLogs.map((log) => {
                    const isExpanded = expandedLogId === log.id
                    return (
                      <div
                        key={log.id}
                        data-testid={`execution-log-card-${log.id}`}
                        className="u-s1 u-bd s-9e1e58ae"
                      >
                        <div
                          className="s-ac22dd50"
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        >
                          <div className="s-892a0227">
                            <span
                              className={['u-dyn-bd', (log.triggerType === 'auto_reply' ? 'u-wash-warn' : 'u-wash-info'), (log.triggerType === 'auto_reply' ? 'u-warn' : 'u-info')].filter(Boolean).join(' ')} style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 8px', borderRadius: 4, '--dyn-bd': `1px solid ${log.triggerType === 'auto_reply' ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--info) 30%, transparent)'}` }}
                            >
                              {log.triggerType === 'auto_reply' ? '⚡ Real-Time Auto-Reply' : '👤 Manual Dispatch'}
                            </span>
                            <span className="u-text s-fc34ba0b">{log.channelName}</span>
                            <span className="u-muted s-a1145300">by {log.sender}</span>
                            <span className="u-muted s-a1145300">• {log.timestamp}</span>
                          </div>
    
                          <div className="s-ca8dfae5">
                            <span className="u-ok u-wash-ok u-bd-ok-soft s-7b23ad46">
                              ✓ Delivered
                            </span>
                            <span className="u-muted s-11fcdc57">{isExpanded ? '▲' : '▼'}</span>
                          </div>
                        </div>
    
                        {isExpanded && (
                          <div className="u-bt s-d0a11a1c">
                            <StageBox title="Stage 1: Inbound Client Message" badge={`(${log.channelType.toUpperCase()})`}>
                              <div className="u-text s-1edba466">&ldquo;{log.inboundText}&rdquo;</div>
                            </StageBox>
    
                            <StageBox title={`Stage 2: Context Factors & Messages Ingested (${log.ingestedMessages.length} msgs)`} titleColor="var(--accent-text)">
                              <div className="s-4487464a">
                                {log.contextFactors.map((f, idx) => (
                                  <span key={idx} className="u-sec u-s2 u-bd s-350cffc2">
                                    🎯 {f}
                                  </span>
                                ))}
                              </div>
                              <div className="s-bc0172c7">
                                {log.ingestedMessages.map((msg, i) => (
                                  <div key={i} className="u-muted u-s2 s-a8852872">
                                    <span><strong className="u-sec">{msg.user}:</strong> &ldquo;{msg.text}&rdquo;</span>
                                    {msg.reason && <span className="u-muted s-230d006b">{msg.reason}</span>}
                                  </div>
                                ))}
                              </div>
                            </StageBox>
    
                            <StageBox title="Stage 3: Combined Dispatched Prompt" titleColor="var(--warning)" badge={`Model: ${log.model} • Persona: ${log.personaLabel}`}>
                              <pre className="u-accent u-bg s-c3a2927a">
                                {log.combinedPrompt}
                              </pre>
                            </StageBox>
    
                            <StageBox title="Stage 4: Agent Response Sent" titleColor="var(--success)" bg="color-mix(in srgb, var(--success) 5%, transparent)" border="color-mix(in srgb, var(--success) 20%, transparent)" badge={`• Delivered to ${log.channelName}`}>
                              <div className="u-text s-1edba466">&ldquo;{log.agentReply}&rdquo;</div>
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
