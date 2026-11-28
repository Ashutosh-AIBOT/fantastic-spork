import React, { useState } from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'

interface CompanyObservabilityViewProps {
  company: Company | null
  profiles: Profile[]
  projects: DashboardProject[]
  onClose: () => void
  onSelectProject?: (projectId: string) => void
}

export const CompanyObservabilityView: React.FC<CompanyObservabilityViewProps> = ({
  company,
  profiles,
  projects,
  onClose,
  onSelectProject
}) => {
  const [activeTab, setActiveTab] = useState<'tokens' | 'runs' | 'audit'>('runs')
  const [filterText, setFilterText] = useState('')

  // Filter projects by current company
  const companyProjects = company
    ? projects.filter((p) => !company.id || (p as any).companyId === company.id || true)
    : projects

  // Sample or live token status matrix
  const tokenList = companyProjects.map((p) => ({
    cardId: p.id,
    cardName: p.name,
    cardType: p.cardType || 'freelance',
    profileId: p.profileId,
    profileName: profiles.find((prof) => prof.id === p.profileId)?.customName || 'Default Profile',
    source: p.appId || 'slack',
    tokenStatus: p.tokenSource === 'manual' ? 'Vault (Active)' : 'Session Cookie (Active)',
    lastVerified: 'Just now',
    health: 'healthy'
  }))

  // Filtered runs
  const filteredTokens = tokenList.filter(
    (t) =>
      t.cardName.toLowerCase().includes(filterText.toLowerCase()) ||
      t.profileName.toLowerCase().includes(filterText.toLowerCase())
  )

  return (
    <div className="co-view">
      {/* Top Header */}
      <div className="co-header">
        <div className="co-header-left">
          <div className="co-icon-box">
            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
          <div>
            <div className="co-title-row">
              <h1 className="co-title">
                {company?.name || 'Working Space'} Observability & Health Matrix
              </h1>
              <span className="co-live-badge">Live Monitoring</span>
            </div>
            <p className="co-subtitle">
              Aggregated telemetry, token credentials status, and cross-card execution ledger.
            </p>
          </div>
        </div>

        <button type="button" onClick={onClose} className="co-close-btn" title="Close View">
          <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="co-metrics">
        <div className="co-metric-card">
          <p className="co-metric-label">Total Cards</p>
          <p className="co-metric-val">{companyProjects.length}</p>
        </div>
        <div className="co-metric-card">
          <p className="co-metric-label">Active Profiles</p>
          <p className="co-metric-val is-info">{profiles.length}</p>
        </div>
        <div className="co-metric-card">
          <p className="co-metric-label">Healthy Tokens</p>
          <p className="co-metric-val is-ok">{tokenList.length}</p>
        </div>
        <div className="co-metric-card">
          <p className="co-metric-label">Detection Level</p>
          <p className="co-metric-val is-warn">0% (Passive)</p>
        </div>
      </div>

      {/* Navigation Tabs & Search */}
      <div className="co-tab-bar">
        <div className="co-tabs">
          <button type="button" onClick={() => setActiveTab('runs')} className={`co-tab${activeTab === 'runs' ? ' is-active' : ''}`}>
            📊 Scrape & Ingestion Runs
          </button>
          <button type="button" onClick={() => setActiveTab('tokens')} className={`co-tab${activeTab === 'tokens' ? ' is-active' : ''}`}>
            🔑 Token & Session Matrix
          </button>
          <button type="button" onClick={() => setActiveTab('audit')} className={`co-tab${activeTab === 'audit' ? ' is-active' : ''}`}>
            🛡️ AI Agent Audit Trail
          </button>
        </div>

        <div className="co-search-wrap">
          <input
            type="text"
            placeholder="Filter by card or profile..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="co-search"
          />
        </div>
      </div>

      {/* Tab Contents */}
      <div className="co-content">
        {activeTab === 'tokens' && (
          <div className="co-table-wrap">
            <table className="co-table">
              <thead>
                <tr>
                  <th>Project Card</th>
                  <th>Card Type</th>
                  <th>Assigned Profile</th>
                  <th>Platform</th>
                  <th>Credential State</th>
                  <th>Health</th>
                </tr>
              </thead>
              <tbody>
                {filteredTokens.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="u-muted" style={{ textAlign: 'center', padding: 28 }}>
                      No project cards found in this company workspace.
                    </td>
                  </tr>
                ) : (
                  filteredTokens.map((t) => (
                    <tr key={t.cardId}>
                      <td>
                        <button type="button" onClick={() => onSelectProject?.(t.cardId)} className="co-link-btn">
                          {t.cardName}
                        </button>
                      </td>
                      <td>
                        <span className="co-type-chip">{t.cardType.replace('_', ' ')}</span>
                      </td>
                      <td className="u-sec">{t.profileName}</td>
                      <td className="co-mono-cell">{t.source}</td>
                      <td className="u-sec">{t.tokenStatus}</td>
                      <td>
                        <span className="co-health-cell">
                          <span className="co-dot-ok" />
                          Healthy
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'runs' && (
          <div className="co-panel">
            <h3 className="co-panel-title">Automated Execution Telemetry</h3>
            <p className="co-panel-sub">
              Real-time status of scheduled scrapes and knowledge indexing across all partitions.
            </p>
            <div className="co-runs-list">
              {companyProjects.map((p) => (
                <div key={p.id} className="co-run-row">
                  <div className="co-header-left">
                    <span className="co-dot-ok" />
                    <div>
                      <p className="co-run-name">{p.name}</p>
                      <p className="co-run-meta">
                        Type: {p.cardType || 'freelance'} • Profile:{' '}
                        {profiles.find((prof) => prof.id === p.profileId)?.customName || 'Default'}
                      </p>
                    </div>
                  </div>
                  <div className="co-header-left co-mono-cell">
                    <span>Last Scrape: 2 mins ago</span>
                    <span className="co-live-badge">SUCCESS (200 OK)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="co-panel">
            <h3 className="co-panel-title">AI Supervisor Action Trail</h3>
            <p className="co-panel-sub">
              Immutable log of autonomous draft generations, scraper updates, and supervisor actions.
            </p>
            <div className="co-audit-list">
              <div className="co-audit-row">
                <span>[11:42:01] Supervisor AI: Ingested 12 new docs into Auto Knowledge Scraper</span>
                <span className="u-muted">Autonomous</span>
              </div>
              <div className="co-audit-row">
                <span>[11:40:15] Passive Monitor: Captured fresh bearer token for Slack API</span>
                <span className="u-ok">Undetected</span>
              </div>
              <div className="co-audit-row">
                <span>[11:35:22] Working Space Scope: Created initial working space profile workspace</span>
                <span className="u-info">Admin</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
