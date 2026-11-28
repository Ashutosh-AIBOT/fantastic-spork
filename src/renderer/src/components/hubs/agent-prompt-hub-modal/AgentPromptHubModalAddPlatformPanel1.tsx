import React from 'react'
import type { AgentPromptHubModalCtx } from './useAgentPromptHubModal'
import { DASHBOARD_CARD_TABS } from './parts'

export function AgentPromptHubModalAddPlatformPanel1({ c }: { c: AgentPromptHubModalCtx }): React.JSX.Element | null {
  const { onClose, projectName, projectClient, agentModel, selectedPersonaKey, setSelectedPersonaKey, activeCardTab, setActiveCardTab, ingestCount, setIngestCount, lookbackHours, setLookbackHours, maxScrapePerPlatform, setMaxScrapePerPlatform, injectBlockers, setInjectBlockers, injectDeliverables, setInjectDeliverables, savedSuccess, isDashboard, effectiveAgentName, personas, activePersona, assembledPrompt, handleSave, handleResetToDefaults, handleUpdateCurrentCardPrompt, currentEditorValue } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agent-prompt-hub-title"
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
            borderRadius: '12px',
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
                  background: isDashboard ? 'color-mix(in srgb, var(--warning) 15%, transparent)' : 'color-mix(in srgb, var(--accent) 15%, transparent)',
                  border: `1px solid ${isDashboard ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--accent) 30%, transparent)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20
                }}
              >
                <span>{isDashboard ? '📊' : '📝'}</span>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h2
                    id="agent-prompt-hub-title"
                    style={{ margin: 0, fontSize: 17, fontWeight: 600, color: 'var(--text)' }}
                  >
                    {isDashboard ? 'Dashboard AI Prompt & Card Customization' : 'Agent Prompt & Persona Configuration'}
                  </h2>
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
                    {effectiveAgentName}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 650,
                      color: 'var(--accent-label)',
                      background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                      border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)',
                      padding: '2px 8px',
                      borderRadius: 4
                    }}
                  >
                    {agentModel}
                  </span>
                </div>
                <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                  Project: <strong style={{ color: 'var(--text)' }}>{projectName}</strong>
                  {projectClient ? ` • Client: ${projectClient}` : ''} • Isolated configuration for this card
                </p>
              </div>
            </div>
    
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                data-testid="reset-agent-prompt-btn"
                onClick={handleResetToDefaults}
                style={{
                  fontSize: 12,
                  padding: '6px 12px',
                  borderRadius: 8,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontWeight: 500,
                  transition: 'all 0.15s ease'
                }}
                title="Reset prompt overrides for this agent to default settings"
              >
                Reset to Defaults
              </button>
    
              <button
                type="button"
                data-testid="save-agent-prompt-btn"
                onClick={handleSave}
                style={{
                  fontSize: 12.5,
                  padding: '7px 16px',
                  borderRadius: 8,
                  background: savedSuccess ? 'var(--success)' : 'var(--accent-label)',
                  border: 'none',
                  color: 'var(--accent-text)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{savedSuccess ? '✓' : '💾'}</span>
                <span>{savedSuccess ? 'Saved' : 'Save Configuration'}</span>
              </button>
    
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Prompt Hub"
                title="Close Prompt Hub"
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
            {/* Left Column: AI Personas (260px) */}
            <aside
              style={{
                width: 260,
                borderRight: '1px solid var(--border)',
                background: 'var(--surface, var(--surface-1))',
                padding: '16px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                overflowY: 'auto'
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 650,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  padding: '0 8px 6px'
                }}
              >
                {isDashboard ? 'Analytical Personas' : 'AI Personas'} ({personas.length})
              </div>
    
              {personas.map((p) => {
                const isSelected = p.key === selectedPersonaKey
                return (
                  <button
                    key={p.key}
                    type="button"
                    data-testid={`persona-option-${p.key}`}
                    onClick={() => setSelectedPersonaKey(p.key)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: isSelected ? 'color-mix(in srgb, var(--info) 18%, transparent)' : 'transparent',
                      color: isSelected ? 'var(--info)' : 'var(--text-secondary)',
                      border: isSelected ? '1px solid color-mix(in srgb, var(--info) 35%, transparent)' : '1px solid transparent',
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight: isSelected ? 600 : 400,
                      textAlign: 'left',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <span style={{ fontSize: 18 }}>{p.icon}</span>
                      <div style={{ overflow: 'hidden' }}>
                        <div style={{ lineHeight: 1.2, whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{p.label}</div>
                        <div
                          style={{
                            fontSize: 10.5,
                            color: 'var(--text-muted)',
                            marginTop: 3,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            maxWidth: 160
                          }}
                        >
                          {p.description}
                        </div>
                      </div>
                    </div>
                    {isSelected && <span style={{ fontSize: 12, color: 'var(--info)', flexShrink: 0 }}>✓</span>}
                  </button>
                )
              })}
            </aside>
    
            {/* Right Column: Prompts, Card Tabs & Live Preview */}
            <main
              style={{
                flex: 1,
                display: 'flex',
                minHeight: 0,
                background: 'var(--bg-page, var(--bg))',
                overflow: 'hidden'
              }}
            >
              {/* Center Editor */}
              <div
                style={{
                  flex: '1 1 55%',
                  padding: '20px 24px',
                  borderRight: '1px solid var(--border)',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16
                }}
              >
                {/* Dashboard Card Tabs */}
                {isDashboard && (
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
                      Dashboard Cards &amp; Target Modules
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {DASHBOARD_CARD_TABS.map((tab) => {
                        const isActive = activeCardTab === tab.key
                        return (
                          <button
                            key={tab.key}
                            type="button"
                            data-testid={`card-tab-${tab.key}`}
                            onClick={() => setActiveCardTab(tab.key)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: isActive ? 600 : 400,
                              background: isActive ? 'color-mix(in srgb, var(--warning) 20%, transparent)' : 'var(--surface-1)',
                              color: isActive ? 'var(--warning)' : 'var(--text-muted)',
                              border: `1px solid ${isActive ? 'color-mix(in srgb, var(--warning) 40%, transparent)' : 'var(--border)'}`,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <span>{tab.icon}</span>
                            <span>{tab.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
    
                {/* Active Card Scope / Persona Header */}
                <div
                  style={{
                    background: 'var(--surface-1)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: '14px 16px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 18 }}>{activePersona.icon}</span>
                    <span style={{ fontSize: 14, fontWeight: 650, color: 'var(--text)' }}>
                      {isDashboard
                        ? `${DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)?.label}: ${activePersona.label}`
                        : `Selected Persona: ${activePersona.label}`}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                    {isDashboard
                      ? DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)?.targetDesc
                      : activePersona.baseInstruction}
                  </p>
                </div>
    
                {/* Custom Prompt Instructions Box */}
                <div>
                  <label
                    htmlFor="custom-instructions-input"
                    style={{
                      display: 'block',
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text)',
                      marginBottom: 6
                    }}
                  >
                    {isDashboard && activeCardTab !== 'global'
                      ? `Custom AI Prompt for ${DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)?.label}`
                      : 'Custom Instructions & Business Rules'}
                  </label>
                  <textarea
                    id="custom-instructions-input"
                    data-testid="custom-instructions-input"
                    rows={4}
                    value={currentEditorValue}
                    onChange={(e) => handleUpdateCurrentCardPrompt(e.target.value)}
                    placeholder={
                      isDashboard
                        ? 'E.g. Flag any unanswered question older than 2 hours. Do not mark items without verified commits...'
                        : 'E.g. Always thank the client, clarify milestone criteria before approving deliverables...'
                    }
                    style={{
                      width: '100%',
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      padding: '10px 12px',
                      color: 'var(--text)',
                      fontSize: 12.5,
                      fontFamily: 'inherit',
                      resize: 'vertical',
                      outline: 'none'
                    }}
                  />
                </div>
    
                {/* Scrape / Context Limits */}
                <div
                  style={{
                    background: 'var(--surface-1)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: '14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    {isDashboard ? 'Cross-Platform Scraping Limitations' : 'Context Ingestion & RAG Settings'}
                  </div>
    
                  {isDashboard ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 4 }}>
                          Max Messages Scraped / Platform: <strong>{maxScrapePerPlatform}</strong>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          step={5}
                          value={maxScrapePerPlatform}
                          onChange={(e) => setMaxScrapePerPlatform(Number(e.target.value))}
                          style={{ width: '100%' }}
                        />
                      </div>
                      <div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 4 }}>
                          Scraping Lookback: <strong>{lookbackHours} hours</strong>
                        </div>
                        <input
                          type="range"
                          min={6}
                          max={72}
                          step={6}
                          value={lookbackHours}
                          onChange={(e) => setLookbackHours(Number(e.target.value))}
                          style={{ width: '100%' }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Recent Channel Messages to Ingest</span>
                        <span style={{ fontSize: 12, fontWeight: 650, color: 'var(--info)' }}>{ingestCount} msgs</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={40}
                        step={5}
                        value={ingestCount}
                        onChange={(e) => setIngestCount(Number(e.target.value))}
                        style={{ width: '100%' }}
                      />
                      <div style={{ display: 'flex', gap: 14, marginTop: 10 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={injectBlockers}
                            onChange={(e) => setInjectBlockers(e.target.checked)}
                          />
                          Inject Active Blockers
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={injectDeliverables}
                            onChange={(e) => setInjectDeliverables(e.target.checked)}
                          />
                          Inject Milestone Deliverables
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>
    
              {/* Right Side: Live Assembled Prompt Preview */}
              <div
                style={{
                  flex: '1 1 45%',
                  padding: '20px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  background: 'var(--bg)',
                  overflow: 'hidden'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Live Assembled Prompt Preview
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      color: 'var(--info)',
                      background: 'color-mix(in srgb, var(--info) 10%, transparent)',
                      padding: '2px 6px',
                      borderRadius: 4
                    }}
                  >
                    Dynamic
                  </span>
                </div>
                <pre
                  style={{
                    margin: 0,
                    flex: 1,
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: '12px 14px',
                    fontSize: 11.5,
                    lineHeight: 1.5,
                    color: 'var(--accent-label)',
                    fontFamily: 'monospace',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    overflowY: 'auto'
                  }}
                >
                  {assembledPrompt}
                </pre>
              </div>
            </main>
          </div>
        </div>
    </>
  )
}
