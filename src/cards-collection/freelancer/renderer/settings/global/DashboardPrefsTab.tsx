import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function DashboardPrefsTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { settings, onChangeSettings } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header>
          <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--text)' }}>
            📊 Dashboard Preferences
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            Configure global platform ingestion, modular cards, dispatchers, and intelligence panels for project dashboards.
          </p>
        </header>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Platform Ingestion for Dashboard */}
          <div
            style={{
              background: 'var(--surface-1)',
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>
                  🌐 Multiplatform Feed &amp; Scraping Sources
                </h4>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                  Select which platform message streams and activity update the project dashboards by default
                </span>
              </div>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 650,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'color-mix(in srgb, var(--info) 15%, transparent)',
                  color: '#7dd3fc',
                  border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)'
                }}
              >
                Global Platform Rules
              </span>
            </div>

            {/* Slack */}
            <label
              className="settings-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                padding: '6px 0'
              }}
            >
              <div>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  💬 Include Slack Messages &amp; Activity
                </span>
                <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
                  Client and our Slack workspace channels feed into Dashboard
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.showDashboardSlack !== false}
                onChange={(e) => onChangeSettings({ showDashboardSlack: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--info)', cursor: 'pointer' }}
              />
            </label>

            {/* Teams */}
            <label
              className="settings-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                padding: '6px 0'
              }}
            >
              <div>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  👥 Include Microsoft Teams Messages &amp; Activity
                </span>
                <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
                  Teams channels and personal chats feed into Dashboard
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.showDashboardTeams !== false}
                onChange={(e) => onChangeSettings({ showDashboardTeams: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--info)', cursor: 'pointer' }}
              />
            </label>

            {/* WhatsApp */}
            <label
              className="settings-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                padding: '6px 0'
              }}
            >
              <div>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  🟢 Include WhatsApp Messages &amp; Activity
                </span>
                <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
                  WhatsApp Web active chats feed into Dashboard
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.showDashboardWhatsApp !== false}
                onChange={(e) => onChangeSettings({ showDashboardWhatsApp: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--info)', cursor: 'pointer' }}
              />
            </label>
          </div>

          {/* Agent Control & Dispatcher */}
          <div
            style={{
              background: 'var(--surface-1)',
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>
                  🤖 Agent Control &amp; Slack Dispatcher
                </h4>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                  Zero-DOM Direct API autonomous message composer and channel permission matrix
                </span>
              </div>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 650,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: settings.showDashboardAgentControl ? 'color-mix(in srgb, var(--success) 15%, transparent)' : 'rgba(148, 163, 184, 0.15)',
                  color: settings.showDashboardAgentControl ? 'var(--success)' : 'var(--text-muted)',
                  border: settings.showDashboardAgentControl ? '1px solid color-mix(in srgb, var(--success) 30%, transparent)' : '1px solid rgba(148, 163, 184, 0.3)'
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
                padding: '8px 0 0'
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
          </div>

          {/* Card Section Visibility */}
          <div
            style={{
              background: 'var(--surface-1)',
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>
                  📑 Dashboard Sections Visibility
                </h4>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                  Toggle intelligence and activity sections across project cards
                </span>
              </div>
            </div>

            {/* Latest Messages & Feed */}
            <label
              className="settings-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                padding: '6px 0'
              }}
            >
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Show Latest Messages &amp; Activity Feed
              </span>
              <input
                type="checkbox"
                checked={settings.showDashboardActivityFeed !== false}
                onChange={(e) => onChangeSettings({ showDashboardActivityFeed: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--info)', cursor: 'pointer' }}
              />
            </label>

            {/* Needs Attention */}
            <label
              className="settings-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                padding: '6px 0'
              }}
            >
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Show Needs Your Attention Section
              </span>
              <input
                type="checkbox"
                checked={settings.showDashboardAttention !== false}
                onChange={(e) => onChangeSettings({ showDashboardAttention: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--info)', cursor: 'pointer' }}
              />
            </label>

            {/* Decision Vault */}
            <label
              className="settings-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                padding: '6px 0'
              }}
            >
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Show Decision Vault Card
              </span>
              <input
                type="checkbox"
                checked={settings.showDashboardDecisionVault !== false}
                onChange={(e) => onChangeSettings({ showDashboardDecisionVault: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--info)', cursor: 'pointer' }}
              />
            </label>
          </div>
        </div>
      </div>
    </>
  )
}
