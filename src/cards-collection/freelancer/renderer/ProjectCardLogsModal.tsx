import React, { useState, useEffect, useRef, useMemo } from 'react'
import type { LogCategory, LogEntry, LogLevel } from '../../../shared/ipc-contract'
import { PagedRows } from '../../../renderer/src/components/PagedRows'

export interface ProjectCardLogsModalProps {
  open: boolean
  onClose: () => void
  projectId?: string
  projectName?: string
}

const CATEGORIES: Array<{ key: LogCategory | 'all'; label: string; icon: string }> = [
  { key: 'all', label: 'All Events', icon: '📋' },
  { key: 'schedule', label: 'Schedules', icon: '⚡' },
  { key: 'scrape', label: 'Scrapes', icon: '🔄' },
  { key: 'ai', label: 'AI & Copilot', icon: '🧠' },
  { key: 'permission', label: 'Permissions', icon: '🔒' },
  { key: 'dispatch', label: 'Dispatches', icon: '📤' },
  { key: 'throttle', label: 'Throttling', icon: '⚠️' },
  { key: 'a2a', label: 'A2A Tasks', icon: '🤖' }
]

export const ProjectCardLogsModal: React.FC<ProjectCardLogsModalProps> = ({
  open,
  onClose,
  projectId,
  projectName
}) => {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [selectedCategory, setSelectedCategory] = useState<LogCategory | 'all'>('all')
  const [selectedLevel, setSelectedLevel] = useState<LogLevel | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [autoScroll, setAutoScroll] = useState(true)
  const logContainerRef = useRef<HTMLDivElement>(null)
  // Load project logs on open
  useEffect(() => {
    if (!open || !projectId) return

    let cancelled = false
    void window.api.logs
      .getProjectLogs(projectId)
      .then((entries) => {
        if (!cancelled) setLogs(entries || [])
      })
      .catch(() => undefined)

    // Listen for live entries belonging to this project
    const unsub = window.api.logs.onLogEntry((entry) => {
      if (entry.projectId === projectId) {
        setLogs((prev) => {
          const next = [...prev.filter((e) => e.id !== entry.id), entry] // a repeated line replaces its old row
          return next.slice(-500)
        })
      }
    })

    return () => {
      cancelled = true
      unsub?.()
    }
  }, [open, projectId])

  // Auto-scroll when new logs arrive
  useEffect(() => {
    if (autoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight
    }
  }, [logs, autoScroll])

  const filteredLogs = useMemo(() => {
    return logs.filter((entry) => {
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) return false
      if (selectedLevel !== 'all' && entry.level !== selectedLevel) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchMsg = entry.message.toLowerCase().includes(q)
        const matchCat = entry.category.toLowerCase().includes(q)
        const matchMeta = entry.meta ? JSON.stringify(entry.meta).toLowerCase().includes(q) : false
        if (!matchMsg && !matchCat && !matchMeta) return false
      }
      return true
    })
  }, [logs, selectedCategory, selectedLevel, searchQuery])

  const handleClear = async (): Promise<void> => {
    if (!projectId) return
    await window.api.logs.clearProjectLogs(projectId)
    setLogs([])
  }

  if (!open) return null

  return (
    <div role="dialog" aria-modal="true" aria-label="Project Card Logs"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        backgroundColor: 'var(--scrim)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 960,
          height: '85vh',
          maxHeight: 800,
          backgroundColor: 'var(--surface-2)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px var(--scrim)',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(180deg, var(--surface-2) 0%, transparent 100%)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 22 }}>📜</span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                  Project Card Logs
                </h2>
                <span
                  style={{
                    fontSize: 11,
                    padding: '2px 8px',
                    borderRadius: 999,
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-text)',
                    border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
                    fontWeight: 600
                  }}
                >
                  {projectName || 'Active Card'}
                </span>
                <span
                  style={{
                    fontSize: 10.5,
                    padding: '2px 8px',
                    borderRadius: 999,
                    backgroundColor: 'color-mix(in srgb, var(--info) 10%, transparent)',
                    color: 'var(--info)',
                    border: '1px solid color-mix(in srgb, var(--info) 25%, transparent)',
                    fontWeight: 500
                  }}
                >
                  ⏳ 15m Sliding Window
                </span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                Ephemeral in-memory telemetry for rate limits, schedules, scrape cycles, AI
                auto-replies, and dispatches.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={handleClear}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                backgroundColor: 'color-mix(in srgb, var(--danger) 10%, transparent)',
                border: '1px solid color-mix(in srgb, var(--danger) 30%, transparent)',
                color: 'var(--danger)',
                fontSize: 12,
                cursor: 'pointer',
                fontWeight: 600
              }}
              title="Clear all logs for this project card"
            >
              🗑️ Clear Logs
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                border: 'none',
                background: 'var(--surface-2)',
                color: 'var(--text-muted)',
                fontSize: 18,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Close"
            >
              ×
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div
          style={{
            padding: '10px 20px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
            backgroundColor: 'var(--surface-2)'
          }}
        >
          {/* Category Chips */}
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', flex: 1, paddingBottom: 2 }}>
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setSelectedCategory(c.key)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border:
                    selectedCategory === c.key
                      ? '1px solid var(--accent)'
                      : '1px solid var(--border)',
                  backgroundColor:
                    selectedCategory === c.key
                      ? 'var(--accent-soft)'
                      : 'var(--surface-2)',
                  color: selectedCategory === c.key ? 'var(--accent-text)' : 'var(--text-muted)',
                  fontSize: 11.5,
                  cursor: 'pointer',
                  fontWeight: selectedCategory === c.key ? 600 : 500,
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <span>{c.icon}</span>
                <span>{c.label}</span>
              </button>
            ))}
          </div>

          {/* Level Filter */}
          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value as LogLevel | 'all')}
            style={{
              padding: '4px 8px',
              borderRadius: 6,
              backgroundColor: 'var(--field)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              fontSize: 11.5
            }}
          >
            <option value="all">All Levels</option>
            <option value="info">Info</option>
            <option value="warn">Warnings</option>
            <option value="error">Errors</option>
          </select>

          {/* Search Query */}
          <input
            type="text"
            placeholder="Search logs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              backgroundColor: 'var(--field)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              fontSize: 11.5,
              width: 140
            }}
          />

          {/* Auto-scroll toggle */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11,
              color: 'var(--text-muted)',
              cursor: 'pointer'
            }}
          >
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
            />
            Auto-scroll
          </label>
        </div>

        {/* Logs list */}
        <div
          ref={logContainerRef}
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '12px 20px',
            fontFamily: 'monospace',
            fontSize: 12,
            lineHeight: 1.5
          }}
        >
          {filteredLogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: 32 }}>📜</span>
              <p style={{ marginTop: 8 }}>
                No logs found for this project card in the last 15 minutes.
              </p>
            </div>
          ) : (
            <PagedRows items={filteredLogs}>{(entry) => {
              const levelColor =
                entry.level === 'error' ? 'var(--danger)' : entry.level === 'warn' ? 'var(--warning)' : 'var(--info)'
              const timeStr = new Date(entry.ts).toLocaleTimeString()

              return (
                <div
                  key={entry.id}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 4,
                    marginBottom: 4,
                    backgroundColor: 'var(--surface-2)',
                    borderLeft: `3px solid ${levelColor}`,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10
                  }}
                >
                  <span style={{ color: 'var(--text-muted)', fontSize: 11, flexShrink: 0 }}>{timeStr}</span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      padding: '1px 6px',
                      borderRadius: 4,
                      backgroundColor: `${levelColor}20`,
                      color: levelColor,
                      flexShrink: 0
                    }}
                  >
                    {entry.category}
                  </span>
                  <div style={{ flex: 1, minWidth: 0, wordBreak: 'break-word', color: 'var(--text)' }}>
                    <span>{entry.message}</span>
                    {entry.meta ? (
                      <pre
                        style={{
                          margin: '4px 0 0 0',
                          padding: '4px 8px',
                          borderRadius: 4,
                          backgroundColor: 'var(--surface-2)',
                          color: 'var(--text-muted)',
                          fontSize: 11,
                          overflowX: 'auto'
                        }}
                      >
                        {JSON.stringify(entry.meta, null, 2)}
                      </pre>
                    ) : null}
                  </div>
                </div>
              )
            }}</PagedRows>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '8px 20px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 11.5,
            color: 'var(--text-muted)',
            backgroundColor: 'var(--surface-2)'
          }}
        >
          <span>
            Showing <strong style={{ color: 'var(--text-secondary)' }}>{filteredLogs.length}</strong> of{' '}
            <strong style={{ color: 'var(--text-secondary)' }}>{logs.length}</strong> entries
          </span>
          <span>⚡ Ephemeral 15m in-memory sliding buffer</span>
        </div>
      </div>
    </div>
  )
}
export default ProjectCardLogsModal
