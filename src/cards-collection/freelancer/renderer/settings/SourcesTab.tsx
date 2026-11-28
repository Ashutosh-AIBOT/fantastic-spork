import React from "react"
import type { DashboardProject, ProjectSource } from "../../../../shared/dashboard-contract"
import { DASHBOARD_SCHEDULE_INTERVALS } from "../../../../shared/dashboard-contract"
import type { Profile } from "../../../../shared/types"
import { SourceStatusBadge } from "../sources"

export interface SourcesTabProps {
  project: DashboardProject
  profiles: Profile[]
  sourceNotice: string | null
  setSourceNotice: (s: string | null) => void
  scrapingSourceId: string | null
  setLogsOpen: (open: boolean) => void
  setCardAddModalOpen: (open: boolean) => void
  setCardAddModalTab: (tab: "global" | "my") => void
  setControlSourceId: (id: string | null) => void
  handleToggleSourceEnabled: (sourceId: string, currentEnabled: boolean) => Promise<void>
  handleScrapeSource: (sourceId: string) => Promise<void>
  handleRemoveSource: (sourceId: string) => Promise<void>
  handleUpdateSourceSettings: (sourceId: string, patch: Partial<ProjectSource>) => Promise<void>
  handleScrapeWorkspaceDirect: (profileId: string, teamId: string, teamName: string, role: "client" | "ours") => Promise<void>
  handleAddWorkspaceSourceDirect: (profileId: string, teamId: string, teamName: string, role: "client" | "ours") => Promise<string>
  handleToggleChannelPermission: (sourceId: string, channelId: string, tier: "dash" | "read" | "write" | "auto_reply", currentValue: boolean) => Promise<void>
}

export function SourcesTab({
  project,
  profiles,
  sourceNotice,
  setSourceNotice: _setSourceNotice,
  scrapingSourceId,
  setLogsOpen,
  setCardAddModalOpen: _setCardAddModalOpen,
  setCardAddModalTab: _setCardAddModalTab,
  setControlSourceId,
  handleToggleSourceEnabled,
  handleScrapeSource,
  handleRemoveSource,
  handleUpdateSourceSettings,
  handleScrapeWorkspaceDirect,
  handleAddWorkspaceSourceDirect: _handleAddWorkspaceSourceDirect,
  handleToggleChannelPermission
}: SourcesTabProps): React.JSX.Element {
  return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <section className="ws-settings-section">
                <header className="ws-settings-head">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h4>Connected Sources</h4>
                      <p>Active token and passive browser automation sources feeding this project.</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="dash-subtle"
                        onClick={() => setLogsOpen(true)}
                        style={{ fontSize: 13, padding: '6px 12px' }}
                      >
                        📋 View Run Logs
                      </button>
                    </div>
                  </div>
                </header>

                {sourceNotice && (
                  <div style={{ padding: '8px 12px', background: 'color-mix(in srgb, var(--success) 10%, transparent)', color: 'var(--success)', borderRadius: 6, fontSize: 13 }}>
                    {sourceNotice}
                  </div>
                )}

                {/* 1. GLOBAL ACCOUNTS & WORKSPACES */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 15 }}>🌐</span>
                      <h5 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
                        Global Accounts &amp; Workspaces
                      </h5>
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Available across all profiles (Slack, Custom Links)
                    </span>
                  </div>

                  {(() => {
                    const globalProfiles = profiles.filter(
                      (p) => p.isGlobalProfile || p.accountScope === 'global' || p.accountScope === 'both'
                    )
                    const hasAny = globalProfiles.some(
                      (p) => (p.apps?.slack?.availableWorkspaces?.length ?? 0) > 0 || (p.customLinks?.length ?? 0) > 0
                    )
                    if (!hasAny) {
                      return (
                        <div style={{ padding: 14, border: '1px dashed var(--border)', borderRadius: 8, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>
                          No connected Slack workspaces or links found in global profiles.
                        </div>
                      )
                    }

                    return globalProfiles.map((p) => {
                      const pName = p.customName || p.displayName
                      const slackWorkspaces = p.apps?.slack?.availableWorkspaces ?? []
                      const customLinks = p.customLinks ?? []
                      if (slackWorkspaces.length === 0 && customLinks.length === 0) return null

                      return (
                        <div
                          key={`global-${p.id}`}
                          style={{
                            background: 'rgba(0, 0, 0, 0.2)',
                            border: '1px solid var(--border)',
                            borderRadius: 8,
                            padding: 12,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 10
                          }}
                        >
                          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }}>
                            👤 {pName}
                          </div>

                          {slackWorkspaces.map((gw) => {
                            const existingSource = (project.sources ?? []).find(
                              (s) => s.workspaceId === gw.teamId && (s.profileId === p.id || !s.profileId)
                            )
                            const isAttached = Boolean(existingSource)
                            const isActive = isAttached && existingSource?.enabled !== false
                            const isScraping = scrapingSourceId === existingSource?.id

                            return (
                              <div
                                key={`gw-${p.id}-${gw.teamId}`}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '10px 14px',
                                  background: 'var(--surface-1)',
                                  border: `1px solid ${isActive ? 'color-mix(in srgb, var(--accent) 30%, transparent)' : 'var(--border)'}`,
                                  borderRadius: 6
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <span style={{ fontSize: 14 }}>🏢</span>
                                  <div>
                                    <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)' }}>
                                      {gw.teamName}
                                    </div>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                      Slack Workspace · ID: {gw.teamId}
                                    </div>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  {isAttached ? (
                                    <>
                                      <button
                                        type="button"
                                        className="dash-subtle"
                                        disabled={!isActive || isScraping}
                                        style={{
                                          fontSize: 12,
                                          padding: '4px 10px',
                                          color: isActive ? 'var(--success)' : 'var(--text-muted)',
                                          cursor: isActive && !isScraping ? 'pointer' : 'not-allowed'
                                        }}
                                        onClick={() => existingSource && void handleScrapeSource(existingSource.id)}
                                        title={`Scrape messages from ${gw.teamName}`}
                                      >
                                        {isScraping ? '⏳ Scraping…' : '🕷 Scrape'}
                                      </button>
                                      <button
                                        type="button"
                                        style={{
                                          fontSize: 12,
                                          padding: '4px 10px',
                                          borderRadius: 4,
                                          border: `1px solid ${isActive ? 'var(--success)' : 'var(--text-muted)'}`,
                                          background: isActive ? 'color-mix(in srgb, var(--success) 15%, transparent)' : 'rgba(100, 116, 139, 0.15)',
                                          color: isActive ? 'var(--success)' : 'var(--text-muted)',
                                          fontWeight: 600,
                                          cursor: 'pointer'
                                        }}
                                        onClick={() => existingSource && void handleToggleSourceEnabled(existingSource.id, existingSource.enabled !== false)}
                                      >
                                        {isActive ? '● Active' : '○ Inactive'}
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      className="dash-subtle"
                                      style={{
                                        fontSize: 12,
                                        padding: '4px 10px',
                                        color: 'var(--info)',
                                        border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)',
                                        borderRadius: 4
                                      }}
                                      onClick={() => void handleScrapeWorkspaceDirect(p.id, gw.teamId, gw.teamName, 'client')}
                                    >
                                      + Attach &amp; Scrape
                                    </button>
                                  )}
                                </div>
                              </div>
                            )
                          })}

                          {customLinks.map((link) => (
                            <div
                              key={`link-${p.id}-${link.id}`}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '8px 14px',
                                background: 'var(--surface-1)',
                                border: '1px solid var(--border)',
                                borderRadius: 6
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <span style={{ fontSize: 14 }}>🔗</span>
                                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>
                                  {link.name}
                                </div>
                              </div>
                              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Custom Link</span>
                            </div>
                          ))}
                        </div>
                      )
                    })
                  })()}
                </div>

                {/* 2. MY ACCOUNTS & 3. CLIENT ACCOUNTS (Attached Card Sources) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 15 }}>💼</span>
                      <h5 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
                        Attached Card Sources
                      </h5>
                    </div>
                  </div>

                  {(!project.sources || project.sources.length === 0) && (
                    <div style={{ padding: 14, border: '1px dashed var(--border)', borderRadius: 8, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>
                      Using default project token connection ({project.tokenSource}).
                    </div>
                  )}

                  {(project.sources ?? []).map((src) => {
                    const isActive = src.enabled !== false
                    const isScraping = scrapingSourceId === src.id

                    return (
                      <div key={src.id} style={{ display: 'flex', flexDirection: 'column' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '12px 16px',
                            border: '1px solid var(--border)',
                            borderRadius: 8,
                            background: 'var(--surface-1)'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <SourceStatusBadge status={src.status ?? 'connected'} lastReadAt={src.lastReadAt} />
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span>{src.role === 'ours' ? '👤 [My Account]' : '💼 [Client Account]'}</span>
                                <span>{src.workspaceName || src.workspaceId}</span>
                              </div>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                {src.kind === 'browser' ? 'Browser session' : 'Token'} · {src.channels.length} channels monitored
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            {src.kind === 'browser' ? (
                              <>
                                <button
                                  type="button"
                                  style={{
                                    fontSize: 12,
                                    padding: '4px 10px',
                                    borderRadius: 6,
                                    border: `1px solid ${src.scheduleEnabled ? 'color-mix(in srgb, var(--success) 40%, transparent)' : 'var(--border-strong)'}`,
                                    background: src.scheduleEnabled ? 'color-mix(in srgb, var(--success) 15%, transparent)' : 'var(--surface-2)',
                                    color: src.scheduleEnabled ? 'var(--success)' : 'var(--text-muted)',
                                    fontWeight: 650,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4
                                  }}
                                  onClick={() =>
                                    void handleUpdateSourceSettings(src.id, {
                                      scheduleEnabled: !src.scheduleEnabled,
                                      scheduleIntervalMinutes: src.scheduleIntervalMinutes ?? 15
                                    })
                                  }
                                  title={src.scheduleEnabled ? 'Click to turn off scheduled background scraping' : 'Click to turn on scheduled background scraping'}
                                >
                                  ⏱ Schedule: {src.scheduleEnabled ? 'ON' : 'OFF'}
                                </button>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 6, padding: '2px 6px' }}>
                                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Every</span>
                                  <select
                                    value={src.scheduleIntervalMinutes ?? 15}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      color: 'var(--text-secondary)',
                                      fontSize: 12,
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      padding: '2px 0'
                                    }}
                                    onChange={(e) =>
                                      void handleUpdateSourceSettings(src.id, {
                                        scheduleIntervalMinutes: Number(
                                          e.target.value
                                        ) as ProjectSource['scheduleIntervalMinutes']
                                      })
                                    }
                                  >
                                    {DASHBOARD_SCHEDULE_INTERVALS.map((m) => (
                                      <option key={m} value={m} style={{ background: 'var(--surface-1)', color: 'var(--text)' }}>
                                        {m < 1 ? `${Math.round(m * 60)}s` : `${m}m`}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <button
                                  type="button"
                                  className="dash-subtle"
                                  style={{ fontSize: 12, padding: '4px 10px' }}
                                  onClick={() => setControlSourceId(src.id)}
                                  title="Open the Slack control page to choose exactly which channels this card reads"
                                >
                                  ☑ Channels ({src.channels.filter((c) => c.enabled !== false).length})
                                </button>
                                <button
                                  type="button"
                                  className="dash-subtle"
                                  style={{ fontSize: 12, padding: '4px 10px' }}
                                  onClick={() => setControlSourceId(src.id)}
                                  title="Open 3-tier Channel Matrix & Permissions"
                                >
                                  ⚙️ Matrix &amp; Agent
                                </button>
                              </>
                            ) : null}
                            {/* Scrape button for all supported browser workspaces (Slack, Teams, WhatsApp) */}
                            {src.kind === 'browser' ? (
                              <button
                                type="button"
                                className="dash-subtle"
                                disabled={isScraping || !isActive}
                                style={{
                                  fontSize: 12,
                                  padding: '4px 10px',
                                  color: isActive ? 'var(--success)' : 'var(--text-muted)',
                                  cursor: isActive && !isScraping ? 'pointer' : 'not-allowed'
                                }}
                                onClick={() => void handleScrapeSource(src.id)}
                                title="Scrape the selected channels (with 2-minute delta buffer)"
                              >
                                {isScraping ? '⏳ Scraping…' : '🕷 Scrape Now'}
                              </button>
                            ) : null}
                            <button
                              type="button"
                              style={{
                                fontSize: 12,
                                padding: '4px 10px',
                                borderRadius: 4,
                                border: `1px solid ${isActive ? 'var(--success)' : 'var(--text-muted)'}`,
                                background: isActive ? 'color-mix(in srgb, var(--success) 15%, transparent)' : 'rgba(100, 116, 139, 0.15)',
                                color: isActive ? 'var(--success)' : 'var(--text-muted)',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                              onClick={() => void handleToggleSourceEnabled(src.id, isActive)}
                            >
                              {isActive ? '● Active' : '○ Inactive'}
                            </button>
                            <button
                              type="button"
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--danger)',
                                fontSize: 12,
                                cursor: 'pointer',
                                padding: '4px 8px'
                              }}
                              onClick={() => void handleRemoveSource(src.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        {/* Per-source scrape policy (DMs, backfill, people) */}
                        {src.kind === 'browser' && (
                          <div
                            style={{
                              marginTop: 6,
                              padding: '10px 14px',
                              background: 'var(--surface-2)',
                              border: '1px solid var(--border)',
                              borderRadius: 8,
                              display: 'flex',
                              gap: 14,
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              fontSize: 12
                            }}
                          >
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              Engine
                              <select
                                value={src.engine ?? 'direct_api'}
                                onChange={(e) =>
                                  void handleUpdateSourceSettings(src.id, {
                                    engine: e.target.value as 'direct_api' | 'browser_dom'
                                  })
                                }
                                style={{ background: 'var(--surface-1)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 4, padding: '2px 6px' }}
                              >
                                <option value="direct_api">⚡ Direct API (~150ms)</option>
                                <option value="browser_dom">🌐 Browser DOM</option>
                              </select>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              DMs
                              <select
                                value={src.allowDms ?? 'inherit'}
                                onChange={(e) =>
                                  void handleUpdateSourceSettings(src.id, {
                                    allowDms: e.target.value as ProjectSource['allowDms']
                                  })
                                }
                              >
                                <option value="inherit">Inherit global</option>
                                <option value="on">Include</option>
                                <option value="off">Exclude</option>
                              </select>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              Backfill
                              <select
                                value={src.backfillHours ?? 6}
                                onChange={(e) =>
                                  void handleUpdateSourceSettings(src.id, {
                                    backfillHours: Number(e.target.value)
                                  })
                                }
                              >
                                {[
                                  { h: 1, label: '1h' },
                                  { h: 3, label: '3h' },
                                  { h: 6, label: '6h' },
                                  { h: 12, label: '12h' },
                                  { h: 24, label: '24h (1d)' },
                                  { h: 72, label: '3d' },
                                  { h: 168, label: '7d' },
                                  { h: 336, label: '14d' },
                                  { h: 720, label: '30d' },
                                  { h: 0, label: 'All History' }
                                ].map(({ h, label }) => (
                                  <option key={h} value={h}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 220 }}>
                              People
                              <input
                                type="text"
                                defaultValue={(src.selectedPeople ?? []).join(', ')}
                                placeholder="Everyone (comma-separated names)"
                                style={{ flex: 1, minWidth: 150 }}
                                onBlur={(e) => {
                                  const people = e.target.value
                                    .split(',')
                                    .map((name) => name.trim())
                                    .filter(Boolean)
                                  void handleUpdateSourceSettings(src.id, {
                                    selectedPeople: people.length > 0 ? people : undefined
                                  })
                                }}
                              />
                            </label>
                            {src.lastScrapeStatus ? (
                              <span
                                style={{
                                  fontSize: 11,
                                  padding: '2px 8px',
                                  borderRadius: 10,
                                  background:
                                    src.lastScrapeStatus === 'success'
                                      ? 'color-mix(in srgb, var(--success) 15%, transparent)'
                                      : src.lastScrapeStatus === 'error'
                                        ? 'color-mix(in srgb, var(--danger) 15%, transparent)'
                                        : 'color-mix(in srgb, var(--warning) 15%, transparent)',
                                  color:
                                    src.lastScrapeStatus === 'success'
                                      ? 'var(--success)'
                                      : src.lastScrapeStatus === 'error'
                                        ? 'var(--danger)'
                                        : 'var(--warning)'
                                }}
                                title={src.lastScrapeError ?? ''}
                              >
                                last: {src.lastScrapeStatus}
                              </span>
                            ) : null}
                          </div>
                        )}

                        {/* Discovered Channels Checklist for Browser Source */}
                        {src.kind === 'browser' && src.channels && src.channels.length > 0 && (
                          <div
                            style={{
                              marginTop: -4,
                              marginBottom: 8,
                              padding: '12px 16px',
                              background: 'var(--surface-2)',
                              borderRadius: '0 0 8px 8px',
                              border: '1px solid var(--border)',
                              borderTop: 'none'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>
                                  Monitored Channels ({src.channels.filter((c) => c.enabled !== false).length}/{src.channels.length} active)
                                </span>
                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                  Auto-discovered public &amp; private locked channels
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setControlSourceId(src.id)}
                                style={{
                                  fontSize: 11,
                                  padding: '3px 8px',
                                  background: 'color-mix(in srgb, var(--accent) 15%, transparent)',
                                  border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)',
                                  color: 'var(--accent-text)',
                                  borderRadius: 4,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4
                                }}
                              >
                                <span>⚙️</span>
                                <span>Full Matrix &amp; Permissions</span>
                              </button>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 6 }}>
                              {src.channels.map((ch) => (
                                <div
                                  key={ch.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 6,
                                    fontSize: 12,
                                    padding: '5px 8px',
                                    background: 'var(--surface-2)',
                                    border: '1px solid var(--border)',
                                    borderRadius: 6
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0, flex: 1 }}>
                                    <span style={{ fontSize: 11, opacity: 0.8 }}>
                                      {ch.isDm || ch.kind === 'dm'
                                        ? '💬'
                                        : ch.isPrivate || ch.kind === 'private'
                                          ? '🔒'
                                          : '#'}
                                    </span>
                                    <span
                                      style={{
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        fontWeight: 500,
                                        color:
                                          ch.enabled !== false || ch.agentRead || ch.agentWrite
                                            ? 'var(--text)'
                                            : 'var(--text-muted)'
                                      }}
                                      title={ch.name || ch.id}
                                    >
                                      {ch.name || ch.id}
                                    </span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                                    <button
                                      type="button"
                                      onClick={() => void handleToggleChannelPermission(src.id, ch.id, 'dash', ch.enabled !== false)}
                                      title="Toggle Dashboard Scrape monitoring"
                                      style={{
                                        padding: '2px 5px',
                                        fontSize: 10,
                                        borderRadius: 3,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        border: `1px solid ${ch.enabled !== false ? 'var(--accent)' : 'rgba(255,255,255,0.1)'}`,
                                        background: ch.enabled !== false ? 'color-mix(in srgb, var(--accent) 25%, transparent)' : 'transparent',
                                        color: ch.enabled !== false ? 'var(--accent-text)' : 'var(--text-muted)'
                                      }}
                                    >
                                      📊 Dash
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleToggleChannelPermission(src.id, ch.id, 'read', Boolean(ch.agentRead))}
                                      title="Toggle Agent Read context permission"
                                      style={{
                                        padding: '2px 5px',
                                        fontSize: 10,
                                        borderRadius: 3,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        border: `1px solid ${ch.agentRead ? 'var(--success)' : 'rgba(255,255,255,0.1)'}`,
                                        background: ch.agentRead ? 'color-mix(in srgb, var(--success) 25%, transparent)' : 'transparent',
                                        color: ch.agentRead ? 'var(--success)' : 'var(--text-muted)'
                                      }}
                                    >
                                      🤖 Read
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleToggleChannelPermission(src.id, ch.id, 'write', Boolean(ch.agentWrite))}
                                      title="Toggle Agent Write permission (autonomous Slack posting)"
                                      style={{
                                        padding: '2px 5px',
                                        fontSize: 10,
                                        borderRadius: 3,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        border: `1px solid ${ch.agentWrite ? 'var(--warning)' : 'rgba(255,255,255,0.1)'}`,
                                        background: ch.agentWrite ? 'color-mix(in srgb, var(--warning) 25%, transparent)' : 'transparent',
                                        color: ch.agentWrite ? 'var(--warning)' : 'var(--text-muted)'
                                      }}
                                    >
                                      ✍️ Write
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleToggleChannelPermission(src.id, ch.id, 'auto_reply', Boolean(ch.autoReply))}
                                      title="Toggle Real-Time Auto-Reply authorization"
                                      style={{
                                        padding: '2px 5px',
                                        fontSize: 10,
                                        borderRadius: 3,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        border: `1px solid ${ch.autoReply ? 'var(--info)' : 'rgba(255,255,255,0.1)'}`,
                                        background: ch.autoReply ? 'color-mix(in srgb, var(--info) 25%, transparent)' : 'transparent',
                                        color: ch.autoReply ? 'var(--info)' : 'var(--text-muted)'
                                      }}
                                    >
                                      ⚡ Reply
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
            </div>
  )
}
