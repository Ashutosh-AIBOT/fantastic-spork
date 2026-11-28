import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LogCategory, LogEntry, LogLevel } from '../../../shared/ipc-contract'
import { useDashboardStore } from '../../../renderer/src/hooks/useDashboard'
import { PagedRows } from '../../../renderer/src/components/PagedRows'

function formatRelativeTime(isoString: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000))
  if (diffSec < 5) return 'just now'
  if (diffSec < 60) return `${diffSec}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  return `${diffHr}h ago`
}

function formatExactTime(isoString: string): string {
  try {
    const d = new Date(isoString)
    return d.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch {
    return ''
  }
}

export function LogsObservabilityTab(): React.JSX.Element {
  const snapshot = useDashboardStore((s) => s.snapshot)
  const projectList = snapshot?.projects || []

  const [logs, setLogs] = useState<LogEntry[]>([])
  const [projectScope, setProjectScope] = useState<string>('all')
  const [levelFilter, setLevelFilter] = useState<LogLevel | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState<LogCategory | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [retentionMinutes, setRetentionMinutes] = useState<number>(15)
  const [autoScroll, setAutoScroll] = useState(true)
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({})
  const [exportNotice, setExportNotice] = useState<string | null>(null)
  const streamEndRef = useRef<HTMLDivElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Load initial logs
  const refreshLogs = useCallback(async () => {
    try {
      if (projectScope === 'all') {
        const recent = await window.api.logs.getRecent()
        setLogs(recent || [])
      } else {
        const scoped = await window.api.logs.getProjectLogs(projectScope)
        setLogs(scoped || [])
      }
    } catch (err) {
      console.error('Failed to load logs', err)
    }
  }, [projectScope])

  useEffect(() => {
    void refreshLogs()
  }, [refreshLogs])

  // Real-time live log subscription
  useEffect(() => {
    const unsubscribe = window.api.logs.onLogEntry((entry: LogEntry) => {
      if (projectScope !== 'all' && entry.projectId !== projectScope) return
      setLogs((prev) => {
        const cutoff = retentionMinutes > 0 ? Date.now() - retentionMinutes * 60 * 1000 : 0
        const filtered = cutoff > 0 ? prev.filter((e) => new Date(e.ts).getTime() >= cutoff) : prev
        return [...filtered.filter((e) => e.id !== entry.id), entry] // a repeated line arrives again with its new count: it replaces its old row
      })
    })
    return () => unsubscribe()
  }, [retentionMinutes, projectScope])

  // Periodic sweeper & relative timer updater every 5s
  useEffect(() => {
    const timer = setInterval(() => {
      if (retentionMinutes > 0) {
        const cutoff = Date.now() - retentionMinutes * 60 * 1000
        setLogs((prev) => prev.filter((e) => new Date(e.ts).getTime() >= cutoff))
      } else {
        setLogs((prev) => [...prev])
      }
    }, 5000)
    return () => clearInterval(timer)
  }, [retentionMinutes])

  // Auto-scroll when new logs arrive and autoScroll is active
  useEffect(() => {
    if (autoScroll && streamEndRef.current) {
      streamEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [logs.length, autoScroll])

  const handleRetentionChange = async (minutes: number): Promise<void> => {
    setRetentionMinutes(minutes)
    try {
      await window.api.logs.setRetention(minutes)
      await refreshLogs()
    } catch (err) {
      console.error('Failed to set retention', err)
    }
  }

  const handleClearLogs = async (): Promise<void> => {
    try {
      if (projectScope === 'all') {
        await window.api.logs.clear()
      } else {
        await window.api.logs.clearProjectLogs(projectScope)
      }
      setLogs([])
    } catch (err) {
      console.error('Failed to clear logs', err)
    }
  }

  const handleExportLogs = async (): Promise<void> => {
    try {
      const res = await window.api.logs.export()
      if (res?.content) {
        const blob = new Blob([res.content], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `orbit-logs-${new Date().toISOString().replace(/[:.]/g, '-')}.log`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)

        setExportNotice(`Exported ${res.count} logs to download file!`)
        setTimeout(() => setExportNotice(null), 3500)
      }
    } catch (err) {
      console.error('Failed to export logs', err)
    }
  }

  const toggleExpand = (id: string): void => {
    setExpandedLogIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  // Filter logs for view
  const filteredLogs = useMemo(() => {
    return logs.filter((entry) => {
      if (levelFilter !== 'all' && entry.level !== levelFilter) return false
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const msgMatch = entry.message.toLowerCase().includes(q)
        const catMatch = entry.category.toLowerCase().includes(q)
        const metaMatch = entry.meta
          ? JSON.stringify(entry.meta).toLowerCase().includes(q)
          : false
        if (!msgMatch && !catMatch && !metaMatch) return false
      }
      return true
    })
  }, [logs, levelFilter, categoryFilter, searchQuery])

  const errorCount = useMemo(() => logs.filter((e) => e.level === 'error').length, [logs])
  const warnCount = useMemo(() => logs.filter((e) => e.level === 'warn').length, [logs])

  return (
    <div className="logs-hub-container" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 1. Top Section: Header & Telemetry Cards */}
      <div className="logs-header-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>📜</span> Application Observability &amp; Logs
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
              Full end-to-end real-time diagnostics, background sync telemetry, and security audit feed.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: '20px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: errorCount > 0 ? 'color-mix(in srgb, var(--danger) 15%, transparent)' : 'color-mix(in srgb, var(--success) 15%, transparent)',
                color: errorCount > 0 ? 'var(--danger)' : 'var(--success)',
                border: errorCount > 0 ? '1px solid color-mix(in srgb, var(--danger) 35%, transparent)' : '1px solid color-mix(in srgb, var(--success) 35%, transparent)'
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: errorCount > 0 ? 'var(--danger)' : 'var(--success)',
                  display: 'inline-block'
                }}
              />
              {errorCount > 0 ? `${errorCount} Active Errors` : 'System Healthy'}
            </span>

            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: '20px',
                background: 'var(--surface-2)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border)'
              }}
            >
              {logs.length} Live Entries
            </span>
          </div>
        </div>

        {/* Structured 4-Card Telemetry Grid */}
        <div className="logs-metric-grid">
          <div className="logs-metric-card">
            <span className="logs-metric-label">📊 Total Tracked</span>
            <div className="logs-metric-value" style={{ color: 'var(--text)' }}>
              {logs.length}
              <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)' }}>events</span>
            </div>
          </div>

          <div className="logs-metric-card">
            <span className="logs-metric-label">⚠️ Errors &amp; Warnings</span>
            <div
              className="logs-metric-value"
              style={{ color: errorCount > 0 ? 'var(--danger)' : warnCount > 0 ? 'var(--warning)' : 'var(--text-muted)' }}
            >
              {errorCount} <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>err</span> · {warnCount}{' '}
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>warn</span>
            </div>
          </div>

          <div className="logs-metric-card">
            <span className="logs-metric-label">⏳ Retention Window</span>
            <div className="logs-metric-value" style={{ color: 'var(--accent-text)' }}>
              {retentionMinutes > 0 ? `${retentionMinutes} min` : 'Session'}
              <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)' }}>auto-purge</span>
            </div>
          </div>

          <div className="logs-metric-card">
            <span className="logs-metric-label">🛡️ Security Redaction</span>
            <div className="logs-metric-value" style={{ color: 'var(--success)' }}>
              Active
              <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)' }}>tokens masked</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Controls & Filtering Bar */}
      <div className="logs-control-bar">
        {/* Left Side: Filters & Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* Project Scope Filter */}
          <select
            value={projectScope}
            onChange={(e) => setProjectScope(e.target.value)}
            className="logs-select"
            aria-label="Filter by project scope"
            style={{ fontWeight: 600, color: 'var(--accent-text)', borderColor: 'color-mix(in srgb, var(--accent) 40%, transparent)' }}
          >
            <option value="all">🌐 All Projects &amp; System</option>
            {projectList.map((p) => (
              <option key={p.project.id} value={p.project.id}>
                📦 {p.project.name || p.project.id}
              </option>
            ))}
          </select>

          {/* Level Filter */}
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as any)}
            className="logs-select"
            aria-label="Filter by log level"
          >
            <option value="all">Level: All</option>
            <option value="error">Level: Error</option>
            <option value="warn">Level: Warn</option>
            <option value="info">Level: Info</option>
            <option value="security">Level: Security</option>
            <option value="debug">Level: Debug</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as any)}
            className="logs-select"
            aria-label="Filter by category"
          >
            <option value="all">Category: All</option>
            <option value="schedule">⚡ Schedules [SCHED]</option>
            <option value="scrape">🔄 Scrape Cycles [SCRAPE]</option>
            <option value="ai">🧠 AI &amp; Auto-Reply [AI]</option>
            <option value="permission">🔒 Permissions [PERM]</option>
            <option value="dispatch">📤 Dispatches [SEND]</option>
            <option value="throttle">⚠️ Rate Limits &amp; Throttle [RATE]</option>
            <option value="a2a">🤖 A2A Protocols [A2A]</option>
            <option value="sync">Sync Engine [SYNC]</option>
            <option value="ui">UI Clicks &amp; Modals [UI]</option>
            <option value="nav">Navigation [NAV]</option>
            <option value="ipc">IPC Bridge [IPC]</option>
            <option value="auth">Authentication [AUTH]</option>
            <option value="sec">Security Audit [SEC]</option>
            <option value="error">Errors [ERROR]</option>
            <option value="system">System Core [SYS]</option>
          </select>

          {/* Search Box */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search logs &amp; payload…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="logs-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '8px',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Right Side: Retention, Live Toggle, Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
            <span>Expire after:</span>
            <select
              value={retentionMinutes}
              onChange={(e) => void handleRetentionChange(Number(e.target.value))}
              className="logs-select"
              aria-label="Log retention duration"
            >
              <option value={5}>5 min</option>
              <option value={15}>15 min (Default)</option>
              <option value={30}>30 min</option>
              <option value={60}>1 hour</option>
              <option value={0}>Until App Closes</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setAutoScroll((prev) => !prev)}
            className={`logs-btn ${autoScroll ? 'logs-btn-primary' : 'logs-btn-secondary'}`}
            title={autoScroll ? 'Auto-scroll active — click to pause' : 'Stream paused — click to resume live scroll'}
          >
            <span>{autoScroll ? '● Live Stream' : '⏸ Paused'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportLogs()}
            className="logs-btn logs-btn-secondary"
            title="Download sanitized logs file"
          >
            <span>📥 Export</span>
          </button>

          <button
            type="button"
            onClick={() => void handleClearLogs()}
            className="logs-btn logs-btn-danger"
            title="Clear all live logs"
          >
            <span>🗑️ Clear</span>
          </button>
        </div>
      </div>

      {exportNotice && (
        <div
          style={{
            padding: '8px 14px',
            borderRadius: '8px',
            background: 'color-mix(in srgb, var(--success) 15%, transparent)',
            border: '1px solid color-mix(in srgb, var(--success) 35%, transparent)',
            color: 'var(--success)',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <span>{exportNotice}</span>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            style={{ background: 'transparent', border: 'none', color: 'var(--success)', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. Structured Console Window */}
      <div className="logs-console-window">
        {/* Terminal Header Bar */}
        <div className="logs-console-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ display: 'inline-flex', gap: '4px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--danger)' }} />
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--warning)' }} />
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
            </span>
            <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>LIVE EVENT CONSOLE</span>
          </div>
          <div>
            <span>
              Showing {filteredLogs.length} of {logs.length} events · Auto-purge: {retentionMinutes > 0 ? `${retentionMinutes}m TTL` : 'Off'}
            </span>
          </div>
        </div>

        {/* Log Entries Viewport */}
        <div ref={containerRef} className="logs-stream-viewport">
          {filteredLogs.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <p style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)' }}>
                No log entries found
              </p>
              <p style={{ margin: '6px 0 0', fontSize: '12px' }}>
                Events will appear here in real time as actions, sync jobs, or errors occur.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <PagedRows items={filteredLogs}>{(entry) => {
                const isExpanded = Boolean(expandedLogIds[entry.id])
                const hasMeta = Boolean(
                  entry.meta &&
                    typeof entry.meta === 'object' &&
                    Object.keys(entry.meta as Record<string, unknown>).length > 0
                )

                // Level colors
                let levelBadgeStyle: React.CSSProperties = {
                  background: 'var(--surface-2)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border)'
                }
                let msgColor = 'var(--text)'

                if (entry.level === 'error') {
                  levelBadgeStyle = {
                    background: 'color-mix(in srgb, var(--danger) 20%, transparent)',
                    color: 'var(--danger)',
                    border: '1px solid color-mix(in srgb, var(--danger) 40%, transparent)'
                  }
                  msgColor = 'var(--danger)'
                } else if (entry.level === 'warn') {
                  levelBadgeStyle = {
                    background: 'color-mix(in srgb, var(--warning) 20%, transparent)',
                    color: 'var(--warning)',
                    border: '1px solid color-mix(in srgb, var(--warning) 40%, transparent)'
                  }
                  msgColor = 'var(--warning)'
                } else if (entry.level === 'security') {
                  levelBadgeStyle = {
                    background: 'var(--accent-soft)',
                    color: 'var(--accent-text)',
                    border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)'
                  }
                  msgColor = 'var(--accent-text)'
                }

                // Category colors
                let catBadgeStyle: React.CSSProperties = {
                  background: 'var(--surface-2)',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border)'
                }

                if (entry.category === 'ui') {
                  catBadgeStyle = { background: 'color-mix(in srgb, var(--info) 15%, transparent)', color: 'var(--info)', border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)' }
                } else if (entry.category === 'nav') {
                  catBadgeStyle = { background: 'var(--accent-soft)', color: 'var(--accent-text)', border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)' }
                } else if (entry.category === 'sync') {
                  catBadgeStyle = { background: 'color-mix(in srgb, var(--info) 15%, transparent)', color: 'var(--info)', border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)' }
                } else if (entry.category === 'ipc') {
                  catBadgeStyle = { background: 'color-mix(in srgb, var(--info) 15%, transparent)', color: 'var(--info)', border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)' }
                } else if (entry.category === 'auth') {
                  catBadgeStyle = { background: 'color-mix(in srgb, var(--success) 15%, transparent)', color: 'var(--success)', border: '1px solid color-mix(in srgb, var(--success) 30%, transparent)' }
                } else if (entry.category === 'sec') {
                  catBadgeStyle = { background: 'color-mix(in srgb, var(--warning) 15%, transparent)', color: 'var(--warning)', border: '1px solid color-mix(in srgb, var(--warning) 30%, transparent)' }
                } else if (entry.category === 'error') {
                  catBadgeStyle = { background: 'color-mix(in srgb, var(--danger) 15%, transparent)', color: 'var(--danger)', border: '1px solid color-mix(in srgb, var(--danger) 30%, transparent)' }
                }

                return (
                  <div key={entry.id} className={`log-item-row ${entry.level === 'error' ? 'is-error' : ''}`}>
                    <div className="log-row-main">
                      <div className="log-row-left">
                        {/* Time */}
                        <span className="log-time" title={entry.ts}>
                          {formatExactTime(entry.ts)} ({formatRelativeTime(entry.ts)})
                        </span>

                        {/* Level */}
                        <span className="log-badge-level" style={levelBadgeStyle}>
                          {entry.level}
                        </span>

                        {/* Category */}
                        <span className="log-badge-cat" style={catBadgeStyle}>
                          [{entry.category.toUpperCase()}]
                        </span>

                        {/* Message */}
                        <span className="log-message-text" style={{ color: msgColor }}>
                          {entry.message}
                        </span>
                      </div>

                      {/* Payload toggle button */}
                      {hasMeta ? (
                        <button
                          type="button"
                          onClick={() => toggleExpand(entry.id)}
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '3px 8px',
                            borderRadius: '4px',
                            background: isExpanded ? 'color-mix(in srgb, var(--accent) 25%, transparent)' : 'var(--surface-2)',
                            color: isExpanded ? 'var(--accent-text)' : 'var(--text-muted)',
                            border: isExpanded ? '1px solid color-mix(in srgb, var(--accent) 40%, transparent)' : '1px solid var(--border)',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {isExpanded ? 'Hide Payload ▲' : 'Payload { }'}
                        </button>
                      ) : null}
                    </div>

                    {/* Expandable JSON Metadata */}
                    {hasMeta && isExpanded ? (
                      <div className="log-payload-box">
                        <pre style={{ margin: 0 }}>{JSON.stringify(entry.meta, null, 2)}</pre>
                      </div>
                    ) : null}
                  </div>
                )
              }}</PagedRows>
              <div ref={streamEndRef} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
