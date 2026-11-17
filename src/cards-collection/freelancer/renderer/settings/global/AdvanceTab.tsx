import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function AdvanceTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { settings, onChangeSettings, setActiveTab } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#f8fafc' }}>
            🎛️ Advance Control
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#94a3b8' }}>
            Fine-grained appearance look and Freelancer Project Card preset configurations.
          </p>
        </header>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Card: Dashboard Agent Control & Slack Dispatcher */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.4)',
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '14px', color: '#e2e8f0', fontWeight: 600 }}>
                  🤖 Dashboard Agent Control &amp; Slack Dispatcher
                </h4>
                <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
                  Autonomous message composer and channel permission matrix on the project dashboard
                </span>
              </div>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 650,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: settings.showDashboardAgentControl ? 'rgba(74, 222, 128, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                  color: settings.showDashboardAgentControl ? '#86efac' : '#94a3b8',
                  border: settings.showDashboardAgentControl ? '1px solid rgba(74, 222, 128, 0.3)' : '1px solid rgba(148, 163, 184, 0.3)'
                }}
              >
                {settings.showDashboardAgentControl ? 'Visible' : 'Hidden by Default'}
              </span>
            </div>

            <label
              className="settings-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                padding: '6px 0 0'
              }}
            >
              <span style={{ fontSize: '13px', color: '#cbd5e1' }}>
                Show Agent Control &amp; Slack Dispatcher Card
              </span>
              <input
                type="checkbox"
                checked={Boolean(settings.showDashboardAgentControl)}
                onChange={(e) => onChangeSettings({ showDashboardAgentControl: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: '#3b82f6', cursor: 'pointer' }}
              />
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: '4px' }}>
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  background: 'rgba(59, 130, 246, 0.12)',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  borderRadius: '6px',
                  color: '#60a5fa',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                <span>Configure Dashboard Rules &amp; Platforms</span>
                <span>➔</span>
              </button>
            </div>
          </div>

          {/* Card 1: Appearance Look & Header */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.4)',
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '14px', color: '#e2e8f0', fontWeight: 600 }}>
                  👁️ Appearance Look &amp; Header
                </h4>
                <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
                  Theme mode and header appearance controls at the top of the sidebar
                </span>
              </div>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'rgba(99, 102, 241, 0.15)',
                  color: '#c7d2fe',
                  border: '1px solid rgba(99, 102, 241, 0.3)'
                }}
              >
                Sidebar Header
              </span>
            </div>

            <label className="settings-row">
              <span>Default Appearance Look</span>
              <select
                value={settings.sidebarLook ?? 'ancient'}
                onChange={(e) =>
                  onChangeSettings({
                    sidebarLook: e.target.value as 'minimal' | 'ancient' | 'new-cosmic' | 'basic'
                  })
                }
              >
                <option value="basic">Basic Look (Simple foundation)</option>
                <option value="minimal">Minimal Look (Clean &amp; compact)</option>
                <option value="new-cosmic">New Cosmic (Futuristic exploration)</option>
                <option value="ancient">Ancient Look (Default established theme)</option>
              </select>
            </label>

            <label className="settings-row">
              <span>
                Show Look Switcher in Sidebar Header
                <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                  Displays the [ Basic ] [ Minimal ] [ Cosmic ] [ Ancient ] toggle row at the top of the sidebar
                </span>
              </span>
              <input
                type="checkbox"
                checked={settings.showLookSwitcher ?? true}
                onChange={(e) =>
                  onChangeSettings({ showLookSwitcher: e.target.checked })
                }
              />
            </label>
          </div>

          {/* Card 2: Freelancer Project Card Presets */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.4)',
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '14px', color: '#e2e8f0', fontWeight: 600 }}>
                  📁 Freelancer Project Card Presets
                </h4>
                <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
                  Baseline apps and web platforms preloaded into Freelancer Project Cards (My Accounts, Sidebar &amp; Top Navbar)
                </span>
              </div>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'rgba(20, 184, 166, 0.15)',
                  color: '#99f6e4',
                  border: '1px solid rgba(20, 184, 166, 0.3)'
                }}
              >
                Freelancer Card Presets
              </span>
            </div>

            <div className="settings-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span>Freelancer Card Base Apps &amp; Websites Layout</span>
                <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                  Choose the baseline apps and web tools automatically preloaded on Freelancer Project Cards
                </span>
              </div>
              <select
                value={settings.baseAppLayout ?? 'extended'}
                onChange={(e) =>
                  onChangeSettings({
                    baseAppLayout: e.target.value as 'none' | 'standard' | 'extended' | 'full' | 'focus'
                  })
                }
                style={{
                  background: '#0f172a',
                  color: '#f8fafc',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                <option value="none">Option 0: Minimal (Dashboard + Agent only, no preset websites; a card's own Slack/Teams/WhatsApp tabs still show)</option>
                <option value="standard">Option 1: Standard (Dashboard + Agent + Slack, Teams, WhatsApp tabs)</option>
                <option value="extended">Option 2 (Default): Extended (Standard + Claude, ChatGPT, AgentWork)</option>
                <option value="full">Option 3: All-in-One (Standard + AgentWork + 6 top tools)</option>
                <option value="focus">Option 4: AI Focus (Claude, ChatGPT, Perplexity, AgentWork, Notion; no chat apps)</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
