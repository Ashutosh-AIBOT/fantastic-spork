import { LAYOUT_OPTIONS } from './layout-options'
import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function AdvanceTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { settings, onChangeSettings, setActiveTab } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header>
          <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--text)' }}>
            🎛️ Advance Control
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            Fine-grained appearance look and Freelancer Project Card preset configurations.
          </p>
        </header>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Card: Dashboard Agent Control & Slack Dispatcher */}
          <div
            style={{
              background: 'var(--surface-1)',
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>
                  🤖 Dashboard Agent Control &amp; Slack Dispatcher
                </h4>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                  Autonomous message composer and channel permission matrix on the project dashboard
                </span>
              </div>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 650,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: settings.showDashboardAgentControl ? 'color-mix(in srgb, var(--success) 15%, transparent)' : 'var(--surface-2)',
                  color: settings.showDashboardAgentControl ? 'var(--success)' : 'var(--text-muted)',
                  border: settings.showDashboardAgentControl ? '1px solid color-mix(in srgb, var(--success) 30%, transparent)' : '1px solid var(--border)'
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
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Show Agent Control &amp; Slack Dispatcher Card
              </span>
              <input
                type="checkbox"
                checked={Boolean(settings.showDashboardAgentControl)}
                onChange={(e) => onChangeSettings({ showDashboardAgentControl: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--info)', cursor: 'pointer' }}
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
                  background: 'color-mix(in srgb, var(--info) 12%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)',
                  borderRadius: '6px',
                  color: 'var(--info)',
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
              background: 'var(--surface-1)',
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>
                  👁️ Appearance Look &amp; Header
                </h4>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                  Theme mode and header appearance controls at the top of the sidebar
                </span>
              </div>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'color-mix(in srgb, var(--accent) 15%, transparent)',
                  color: 'var(--accent-text)',
                  border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)'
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
                <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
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
              background: 'var(--surface-1)',
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>
                  📁 Freelancer Project Card Presets
                </h4>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                  Baseline apps and web platforms preloaded into Freelancer Project Cards (My Accounts, Sidebar &amp; Top Navbar)
                </span>
              </div>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'color-mix(in srgb, var(--info) 15%, transparent)',
                  color: 'var(--info)',
                  border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)'
                }}
              >
                Freelancer Card Presets
              </span>
            </div>

            <div className="settings-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span>Freelancer Card Base Apps &amp; Websites Layout</span>
                <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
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
                  background: 'var(--surface-1)',
                  color: 'var(--text)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                {LAYOUT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
