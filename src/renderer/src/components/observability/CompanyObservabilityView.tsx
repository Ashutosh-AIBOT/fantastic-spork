import React, { useEffect, useState } from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'
import type { ActivityEvent } from '../../../../shared/card-activity'
import type { WorkEvent } from '../../../../shared/report-centre'
import { SyncReportLine } from '../smart-ai/sync/SyncReportLine'

interface CompanyObservabilityViewProps {
  company: Company | null
  profiles: Profile[]
  projects: DashboardProject[]
  onClose: () => void
  onSelectProject?: (projectId: string) => void
}
const hm = (t: number): string => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const RUN_KINDS = new Set(['scrape', 'cleanup', 'research'])

/** The Observation view: only what was recorded. Runs = the work journal's scraping, cleaning and research lines; audit = the agent events of the activity log (MCP calls, questions to Xomni); credentials = how each card signs in (no health is claimed here). */
export const CompanyObservabilityView: React.FC<CompanyObservabilityViewProps> = ({ company, profiles, projects, onClose, onSelectProject }) => {
  const [activeTab, setActiveTab] = useState<'tokens' | 'runs' | 'audit'>('runs')
  const [filterText, setFilterText] = useState('')
  const [runs, setRuns] = useState<WorkEvent[] | null>(null)
  const [agent, setAgent] = useState<ActivityEvent[] | null>(null)
  useEffect(() => {
    let live = true
    void window.api?.collections?.reportWorkRecent?.(7).then((r) => { if (live) setRuns(r?.ok ? r.value.filter((e) => RUN_KINDS.has(e.kind)).sort((a, b) => b.t - a.t).slice(0, 100) : []) }).catch(() => { if (live) setRuns([]) })
    void window.api?.collections?.activityCombined?.({ kinds: ['agent'], limit: 100 }).then((r) => { if (live) setAgent(r?.ok ? [...r.value].sort((a, b) => b.t - a.t) : []) }).catch(() => { if (live) setAgent([]) })
    return () => { live = false }
  }, [])
  const q = filterText.toLowerCase()
  const nameOf = (pid: string): string => profiles.find((p) => p.id === pid)?.customName || 'Default profile'
  const cards = projects.map((p) => ({ id: p.id, name: p.name, type: p.cardType || 'freelance', profile: nameOf(p.profileId), platform: p.appId || '—', how: p.tokenSource === 'manual' ? 'Saved key' : 'Browser session' }))
  const shownCards = cards.filter((c) => c.name.toLowerCase().includes(q) || c.profile.toLowerCase().includes(q))
  const shownRuns = (runs ?? []).filter((e) => `${e.title} ${e.source}`.toLowerCase().includes(q))
  const shownAgent = (agent ?? []).filter((e) => `${e.detail ?? ''} ${e.source?.method ?? ''} ${e.cardId}`.toLowerCase().includes(q))
  const today = new Date().toLocaleDateString('en-CA'); const agentToday = (agent ?? []).filter((e) => new Date(e.t).toLocaleDateString('en-CA') === today).length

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
              <span className="co-live-badge">From the logs</span>
            </div>
            <p className="co-subtitle">
              What the app and its agents really did, read from the journal and the activity logs.
            </p>
          </div>
        </div>

        <button type="button" onClick={onClose} className="co-close-btn" title="Close View">
          <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="co-metrics">
        <div className="co-metric-card"><p className="co-metric-label">Cards</p><p className="co-metric-val">{projects.length}</p></div>
        <div className="co-metric-card"><p className="co-metric-label">Profiles</p><p className="co-metric-val is-info">{profiles.length}</p></div>
        <div className="co-metric-card"><p className="co-metric-label">Agent events today</p><p className="co-metric-val is-ok">{agent === null ? '…' : agentToday}</p></div>
        <div className="co-metric-card"><p className="co-metric-label">Runs in the last 7 days</p><p className="co-metric-val">{runs === null ? '…' : runs.length}</p></div>
      </div>
      <div className="co-panel-sub" style={{ margin: '0 0 8px' }}><SyncReportLine /></div>

      <div className="co-tab-bar">
        <div className="co-tabs">
          <button type="button" onClick={() => setActiveTab('runs')} className={`co-tab${activeTab === 'runs' ? ' is-active' : ''}`}>📊 Scrape, Clean &amp; Research Runs</button>
          <button type="button" onClick={() => setActiveTab('tokens')} className={`co-tab${activeTab === 'tokens' ? ' is-active' : ''}`}>🔑 Token &amp; Session Matrix</button>
          <button type="button" onClick={() => setActiveTab('audit')} className={`co-tab${activeTab === 'audit' ? ' is-active' : ''}`}>🛡️ Agent Audit Trail</button>
        </div>
        <div className="co-search-wrap"><input type="text" placeholder="Filter…" value={filterText} onChange={(e) => setFilterText(e.target.value)} className="co-search" /></div>
      </div>

      <div className="co-content">
        {activeTab === 'tokens' && (
          <div className="co-table-wrap" data-testid="co-tokens">
            <table className="co-table">
              <thead><tr><th>Project Card</th><th>Card Type</th><th>Assigned Profile</th><th>Platform</th><th>How it signs in</th></tr></thead>
              <tbody>
                {shownCards.length === 0 ? <tr><td colSpan={5} className="u-muted">No project cards found.</td></tr> : shownCards.map((t) => (
                  <tr key={t.id}>
                    <td><button type="button" onClick={() => onSelectProject?.(t.id)} className="co-link-btn">{t.name}</button></td>
                    <td><span className="co-type-chip">{t.type.replace('_', ' ')}</span></td>
                    <td className="u-sec">{t.profile}</td><td className="co-mono-cell">{t.platform}</td><td className="u-sec">{t.how}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="u-muted">Whether a key still works is checked on the card itself; nothing here claims it is healthy.</p>
          </div>
        )}
        {activeTab === 'runs' && (
          <div className="co-panel" data-testid="co-runs">
            <h3 className="co-panel-title">Scraping, cleaning and research</h3>
            <p className="co-panel-sub">The lines the app wrote to its work journal in the last 7 days.</p>
            <div className="co-runs-list">
              {runs === null ? <p className="u-muted">Reading…</p> : shownRuns.length === 0 ? <p className="u-muted">Nothing has been recorded yet.</p> : shownRuns.map((e) => (
                <div key={e.id} className="co-run-row">
                  <div className="co-header-left"><span className={e.status === 'missed' ? 'co-dot-bad' : 'co-dot-ok'} /><div><p className="co-run-name">{e.title}</p><p className="co-run-meta">{e.kind} · {e.source}{e.detail ? ` · ${e.detail}` : ''}</p></div></div>
                  <div className="co-header-left co-mono-cell"><span>{hm(e.t)}</span></div>
                </div>
              ))}
            </div>
          </div>
        )}
        {activeTab === 'audit' && (
          <div className="co-panel" data-testid="co-audit">
            <h3 className="co-panel-title">What agents did</h3>
            <p className="co-panel-sub">Agent calls and questions from the activity log, newest first. Values and typed text are never recorded.</p>
            <div className="co-audit-list">
              {agent === null ? <p className="u-muted">Reading…</p> : shownAgent.length === 0 ? <p className="u-muted">Nothing has been recorded yet.</p> : shownAgent.map((e, i) => (
                <div key={`${e.t}-${i}`} className="co-audit-row"><span>[{hm(e.t)}] {e.source?.method ?? 'agent'}: {e.detail ?? ''}</span><span className={e.outcome === 'error' ? 'u-err' : 'u-muted'}>{e.outcome ?? ''}</span></div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
