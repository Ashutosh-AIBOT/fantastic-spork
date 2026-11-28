import React from 'react'
import type { AgentPromptHubModalCtx } from './useAgentPromptHubModal'
import { DASHBOARD_CARD_TABS } from './parts'

export function AgentPromptHubModalAddPlatformPanel1({ c }: { c: AgentPromptHubModalCtx }): React.JSX.Element | null {
  const { onClose, projectName, projectClient, agentModel, selectedPersonaKey, setSelectedPersonaKey, activeCardTab, setActiveCardTab, ingestCount, setIngestCount, lookbackHours, setLookbackHours, maxScrapePerPlatform, setMaxScrapePerPlatform, injectBlockers, setInjectBlockers, injectDeliverables, setInjectDeliverables, savedSuccess, isDashboard, effectiveAgentName, personas, activePersona, assembledPrompt, handleSave, handleResetToDefaults, handleUpdateCurrentCardPrompt, currentEditorValue } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel u-text u-bg u-bd u-sh-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agent-prompt-hub-title"
          style={{ width: 'min(1280px, 96vw)', height: 'min(88vh, 800px)', maxHeight: 'min(88vh, 800px)', padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: '12px', userSelect: 'none' }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Header */}
          <header
            className="u-bb u-dyn-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', '--dyn-bg': 'var(--surface-2, var(--surface-1))' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                className={['u-dyn-bd', (isDashboard ? 'u-wash-warn' : 'u-wash-accent')].filter(Boolean).join(' ')} style={{ width: 40, height: 40, borderRadius: 10, '--dyn-bd': `1px solid ${isDashboard ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--accent) 30%, transparent)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}
              >
                <span>{isDashboard ? '📊' : '📝'}</span>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h2
                    id="agent-prompt-hub-title"
                    className="u-text" style={{ margin: 0, fontSize: 17, fontWeight: 600 }}
                  >
                    {isDashboard ? 'Dashboard AI Prompt & Card Customization' : 'Agent Prompt & Persona Configuration'}
                  </h2>
                  <span
                    className={['u-dyn-bd', (isDashboard ? 'u-warn' : 'u-info'), (isDashboard ? 'u-wash-warn' : 'u-wash-info')].filter(Boolean).join(' ')} style={{ fontSize: 11, fontWeight: 650, '--dyn-bd': `1px solid ${isDashboard ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--info) 30%, transparent)'}`, padding: '2px 8px', borderRadius: 4 }}
                  >
                    {effectiveAgentName}
                  </span>
                  <span
                    className="u-accent u-wash-accent u-bd-accent-soft" style={{ fontSize: 11, fontWeight: 650, padding: '2px 8px', borderRadius: 4 }}
                  >
                    {agentModel}
                  </span>
                </div>
                <p className="u-muted" style={{ margin: '3px 0 0', fontSize: 12 }}>
                  Project: <strong className="u-text">{projectName}</strong>
                  {projectClient ? ` • Client: ${projectClient}` : ''} • Isolated configuration for this card
                </p>
              </div>
            </div>
    
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                data-testid="reset-agent-prompt-btn"
                onClick={handleResetToDefaults}
                className="u-s2 u-bd u-sec" style={{ fontSize: 12, padding: '6px 12px', borderRadius: 8, cursor: 'pointer', fontWeight: 500, transition: 'all 0.15s ease' }}
                title="Reset prompt overrides for this agent to default settings"
              >
                Reset to Defaults
              </button>
    
              <button
                type="button"
                data-testid="save-agent-prompt-btn"
                onClick={handleSave}
                className={['u-bd-0 u-on-accent', (savedSuccess ? 'u-bg-ok' : 'u-bg-accent')].filter(Boolean).join(' ')} style={{ fontSize: 12.5, padding: '7px 16px', borderRadius: 8, cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s ease' }}
              >
                <span>{savedSuccess ? '✓' : '💾'}</span>
                <span>{savedSuccess ? 'Saved' : 'Save Configuration'}</span>
              </button>
    
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Prompt Hub"
                title="Close Prompt Hub"
                className="u-clear u-bd u-muted" style={{ fontSize: 13, padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontWeight: 500 }}
              >
                ✕ Close
              </button>
            </div>
          </header>
    
          {/* 2-Column Main Workspace */}
          <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {/* Left Column: AI Personas (260px) */}
            <aside
              className="u-br u-s1" style={{ width: 260, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 6, overflowY: 'auto' }}
            >
              <div
                className="u-muted" style={{ fontSize: 11, fontWeight: 650, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 8px 6px' }}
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
                    className={['u-dyn-bd', (isSelected ? 'u-wash-info' : 'u-clear'), (isSelected ? 'u-info' : 'u-sec')].filter(Boolean).join(' ')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 8, '--dyn-bd': isSelected ? '1px solid color-mix(in srgb, var(--info) 35%, transparent)' : '1px solid transparent', cursor: 'pointer', fontSize: 13, fontWeight: isSelected ? 600 : 400, textAlign: 'left', transition: 'all 0.15s ease' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <span style={{ fontSize: 18 }}>{p.icon}</span>
                      <div style={{ overflow: 'hidden' }}>
                        <div style={{ lineHeight: 1.2, whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{p.label}</div>
                        <div
                          className="u-muted" style={{ fontSize: 10.5, marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}
                        >
                          {p.description}
                        </div>
                      </div>
                    </div>
                    {isSelected && <span className="u-info" style={{ fontSize: 12, flexShrink: 0 }}>✓</span>}
                  </button>
                )
              })}
            </aside>
    
            {/* Right Column: Prompts, Card Tabs & Live Preview */}
            <main
              className="u-bg" style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}
            >
              {/* Center Editor */}
              <div
                className="u-br" style={{ flex: '1 1 55%', padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                {/* Dashboard Card Tabs */}
                {isDashboard && (
                  <div>
                    <div className="u-muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>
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
                            className={['u-dyn-bd', (isActive ? 'u-wash-warn' : 'u-s1'), (isActive ? 'u-warn' : 'u-muted')].filter(Boolean).join(' ')} style={{ padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: isActive ? 600 : 400, '--dyn-bd': `1px solid ${isActive ? 'color-mix(in srgb, var(--warning) 40%, transparent)' : 'var(--border)'}`, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s ease' }}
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
                  className="u-s1 u-bd" style={{ borderRadius: 10, padding: '14px 16px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 18 }}>{activePersona.icon}</span>
                    <span className="u-text" style={{ fontSize: 14, fontWeight: 650 }}>
                      {isDashboard
                        ? `${DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)?.label}: ${activePersona.label}`
                        : `Selected Persona: ${activePersona.label}`}
                    </span>
                  </div>
                  <p className="u-muted" style={{ margin: 0, fontSize: 12, lineHeight: 1.4 }}>
                    {isDashboard
                      ? DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)?.targetDesc
                      : activePersona.baseInstruction}
                  </p>
                </div>
    
                {/* Custom Prompt Instructions Box */}
                <div>
                  <label
                    htmlFor="custom-instructions-input"
                    className="u-text" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6 }}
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
                    className="u-bg u-bd u-text" style={{ width: '100%', borderRadius: 8, padding: '10px 12px', fontSize: 12.5, fontFamily: 'inherit', resize: 'vertical', outline: 'none' }}
                  />
                </div>
    
                {/* Scrape / Context Limits */}
                <div
                  className="u-s1 u-bd" style={{ borderRadius: 10, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  <div className="u-muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>
                    {isDashboard ? 'Cross-Platform Scraping Limitations' : 'Context Ingestion & RAG Settings'}
                  </div>
    
                  {isDashboard ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div>
                        <div className="u-sec" style={{ fontSize: 11.5, marginBottom: 4 }}>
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
                        <div className="u-sec" style={{ fontSize: 11.5, marginBottom: 4 }}>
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
                        <span className="u-sec" style={{ fontSize: 12 }}>Recent Channel Messages to Ingest</span>
                        <span className="u-info" style={{ fontSize: 12, fontWeight: 650 }}>{ingestCount} msgs</span>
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
                        <label className="u-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={injectBlockers}
                            onChange={(e) => setInjectBlockers(e.target.checked)}
                          />
                          Inject Active Blockers
                        </label>
                        <label className="u-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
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
                className="u-bg" style={{ flex: '1 1 45%', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="u-muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>
                    Live Assembled Prompt Preview
                  </span>
                  <span
                    className="u-info u-wash-info" style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4 }}
                  >
                    Dynamic
                  </span>
                </div>
                <pre
                  className="u-bg u-bd u-accent" style={{ margin: 0, flex: 1, borderRadius: 8, padding: '12px 14px', fontSize: 11.5, lineHeight: 1.5, fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflowY: 'auto' }}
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
