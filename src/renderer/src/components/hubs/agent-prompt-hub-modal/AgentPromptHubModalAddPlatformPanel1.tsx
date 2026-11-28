import React from 'react'
import type { AgentPromptHubModalCtx } from './useAgentPromptHubModal'
import { DASHBOARD_CARD_TABS } from './parts'

export function AgentPromptHubModalAddPlatformPanel1({ c }: { c: AgentPromptHubModalCtx }): React.JSX.Element | null {
  const { onClose, projectName, projectClient, agentModel, selectedPersonaKey, setSelectedPersonaKey, activeCardTab, setActiveCardTab, ingestCount, setIngestCount, lookbackHours, setLookbackHours, maxScrapePerPlatform, setMaxScrapePerPlatform, injectBlockers, setInjectBlockers, injectDeliverables, setInjectDeliverables, savedSuccess, isDashboard, effectiveAgentName, personas, activePersona, assembledPrompt, handleSave, handleResetToDefaults, handleUpdateCurrentCardPrompt, currentEditorValue } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel u-text u-bg u-bd u-sh-lg s-58da7320"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agent-prompt-hub-title"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Header */}
          <header
            className="u-bb u-dyn-bg s-4440212b"
          >
            <div className="s-442e685e">
              <div
                className={['u-dyn-bd', (isDashboard ? 'u-wash-warn' : 'u-wash-accent')].filter(Boolean).join(' ')} style={{ width: 40, height: 40, borderRadius: 10, '--dyn-bd': `1px solid ${isDashboard ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--accent) 30%, transparent)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}
              >
                <span>{isDashboard ? '📊' : '📝'}</span>
              </div>
              <div>
                <div className="s-f265ed37">
                  <h2
                    id="agent-prompt-hub-title"
                    className="u-text s-77c79271"
                  >
                    {isDashboard ? 'Dashboard AI Prompt & Card Customization' : 'Agent Prompt & Persona Configuration'}
                  </h2>
                  <span
                    className={['u-dyn-bd', (isDashboard ? 'u-warn' : 'u-info'), (isDashboard ? 'u-wash-warn' : 'u-wash-info')].filter(Boolean).join(' ')} style={{ fontSize: 11, fontWeight: 650, '--dyn-bd': `1px solid ${isDashboard ? 'color-mix(in srgb, var(--warning) 30%, transparent)' : 'color-mix(in srgb, var(--info) 30%, transparent)'}`, padding: '2px 8px', borderRadius: 4 }}
                  >
                    {effectiveAgentName}
                  </span>
                  <span
                    className="u-accent u-wash-accent u-bd-accent-soft s-be76b0f9"
                  >
                    {agentModel}
                  </span>
                </div>
                <p className="u-muted s-c9824e02">
                  Project: <strong className="u-text">{projectName}</strong>
                  {projectClient ? ` • Client: ${projectClient}` : ''} • Isolated configuration for this card
                </p>
              </div>
            </div>
    
            <div className="s-f265ed37">
              <button
                type="button"
                data-testid="reset-agent-prompt-btn"
                onClick={handleResetToDefaults}
                className="u-s2 u-bd u-sec s-71038bcb"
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
                className="u-clear u-bd u-muted s-f62f3e8d"
              >
                ✕ Close
              </button>
            </div>
          </header>
    
          {/* 2-Column Main Workspace */}
          <div className="s-21d43fdd">
            {/* Left Column: AI Personas (260px) */}
            <aside
              className="u-br u-s1 s-4310027d"
            >
              <div
                className="u-muted s-6f71203e"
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
                    <div className="s-35819dbd">
                      <span className="s-ebd2c730">{p.icon}</span>
                      <div className="s-0da05dd9">
                        <div className="s-77709dec">{p.label}</div>
                        <div
                          className="u-muted s-da2660a4"
                        >
                          {p.description}
                        </div>
                      </div>
                    </div>
                    {isSelected && <span className="u-info s-c4549e18">✓</span>}
                  </button>
                )
              })}
            </aside>
    
            {/* Right Column: Prompts, Card Tabs & Live Preview */}
            <main
              className="u-bg s-5a25a079"
            >
              {/* Center Editor */}
              <div
                className="u-br s-bcd1aef1"
              >
                {/* Dashboard Card Tabs */}
                {isDashboard && (
                  <div>
                    <div className="u-muted s-a452cda1">
                      Dashboard Cards &amp; Target Modules
                    </div>
                    <div className="s-454c221e">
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
                  className="u-s1 u-bd s-4197bcf3"
                >
                  <div className="s-e23d3b45">
                    <span className="s-ebd2c730">{activePersona.icon}</span>
                    <span className="u-text s-0ad4f17c">
                      {isDashboard
                        ? `${DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)?.label}: ${activePersona.label}`
                        : `Selected Persona: ${activePersona.label}`}
                    </span>
                  </div>
                  <p className="u-muted s-baa7e7ec">
                    {isDashboard
                      ? DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)?.targetDesc
                      : activePersona.baseInstruction}
                  </p>
                </div>
    
                {/* Custom Prompt Instructions Box */}
                <div>
                  <label
                    htmlFor="custom-instructions-input"
                    className="u-text s-2281714b"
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
                    className="u-bg u-bd u-text s-d67de00c"
                  />
                </div>
    
                {/* Scrape / Context Limits */}
                <div
                  className="u-s1 u-bd s-a231e656"
                >
                  <div className="u-muted s-1c65dd94">
                    {isDashboard ? 'Cross-Platform Scraping Limitations' : 'Context Ingestion & RAG Settings'}
                  </div>
    
                  {isDashboard ? (
                    <div className="s-0fe0e95c">
                      <div>
                        <div className="u-sec s-fb498ae5">
                          Max Messages Scraped / Platform: <strong>{maxScrapePerPlatform}</strong>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          step={5}
                          value={maxScrapePerPlatform}
                          onChange={(e) => setMaxScrapePerPlatform(Number(e.target.value))}
                          className="s-16000cc0"
                        />
                      </div>
                      <div>
                        <div className="u-sec s-fb498ae5">
                          Scraping Lookback: <strong>{lookbackHours} hours</strong>
                        </div>
                        <input
                          type="range"
                          min={6}
                          max={72}
                          step={6}
                          value={lookbackHours}
                          onChange={(e) => setLookbackHours(Number(e.target.value))}
                          className="s-16000cc0"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="s-5dd71743">
                        <span className="u-sec s-11fcdc57">Recent Channel Messages to Ingest</span>
                        <span className="u-info s-59b82290">{ingestCount} msgs</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={40}
                        step={5}
                        value={ingestCount}
                        onChange={(e) => setIngestCount(Number(e.target.value))}
                        className="s-16000cc0"
                      />
                      <div className="s-50a3cba1">
                        <label className="u-muted s-0646c25b">
                          <input
                            type="checkbox"
                            checked={injectBlockers}
                            onChange={(e) => setInjectBlockers(e.target.checked)}
                          />
                          Inject Active Blockers
                        </label>
                        <label className="u-muted s-0646c25b">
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
                className="u-bg s-1aa588c9"
              >
                <div className="s-5c527fc2">
                  <span className="u-muted s-1c65dd94">
                    Live Assembled Prompt Preview
                  </span>
                  <span
                    className="u-info u-wash-info s-76c5a170"
                  >
                    Dynamic
                  </span>
                </div>
                <pre
                  className="u-bg u-bd u-accent s-c1d572ae"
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
