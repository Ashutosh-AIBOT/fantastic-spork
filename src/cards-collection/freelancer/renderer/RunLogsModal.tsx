import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ScrapeRunChannel, ScrapeRunLog, ScrapeRunStatus, ScrapeTrigger } from '../../../shared/dashboard-contract'
import type { AppId } from '../../../shared/types'

const STATUS_LABEL: Record<ScrapeRunStatus, string> = {
  success: 'Success',
  partial: 'Partial',
  error: 'Error',
  stopped: 'Stopped'
}

const STATUS_COLOR: Record<ScrapeRunStatus, { bg: string; fg: string }> = {
  success: { bg: 'color-mix(in srgb, var(--success) 15%, transparent)', fg: 'var(--success)' },
  partial: { bg: 'color-mix(in srgb, var(--warning) 15%, transparent)', fg: 'var(--warning)' },
  error: { bg: 'color-mix(in srgb, var(--danger) 15%, transparent)', fg: 'var(--danger)' },
  stopped: { bg: 'var(--surface-2)', fg: 'var(--text-muted)' }
}

function channelKindLabel(kind: ScrapeRunChannel['kind']): string {
  if (kind === 'dm') return 'DM'
  if (kind === 'group-dm') return 'Group DM'
  if (kind === 'private') return 'Private'
  return 'Public'
}

function timeOf(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export interface ScrapeLogExplorerProps {
  /** undefined = every card (unified logs tab). */
  projectId?: string
  projectName?: string
  sourceId?: string
  platform?: AppId | 'all'
  showProjectColumn?: boolean
  compact?: boolean
}

export function ScrapeLogExplorer({
  projectId,
  projectName,
  sourceId,
  platform,
  showProjectColumn = false,
  compact = false
}: ScrapeLogExplorerProps): React.JSX.Element {
  const [runs, setRuns] = useState<ScrapeRunLog[]>([])
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null)
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<ScrapeRunStatus | 'all'>('all')
  const [triggerFilter, setTriggerFilter] = useState<ScrapeTrigger | 'all'>('all')
  const [engineFilter, setEngineFilter] = useState<'all' | 'direct_api' | 'browser'>('all')
  const [hideEmptyChannels, setHideEmptyChannels] = useState<boolean>(true)
  const [busy, setBusy] = useState(false)

  const fetchRuns = useCallback(async () => {
    try {
      const data = await window.api.dashboard.getScrapeRuns({
        projectId,
        sourceId,
        platform,
        limit: 100,
        status: statusFilter,
        trigger: triggerFilter
      })
      const rows = (data ?? []) as ScrapeRunLog[]
      setRuns(rows)
      setSelectedRunId((current) => current ?? rows[0]?.runId ?? null)
    } catch {
      setRuns([])
    }
  }, [projectId, sourceId, platform, statusFilter, triggerFilter])

  useEffect(() => {
    void fetchRuns()
    if (!window.api?.dashboard?.onScrapeEvent) return undefined
    const unsubscribe = window.api.dashboard.onScrapeEvent((event: { type?: string }) => {
      if (
        event.type === 'run_started' ||
        event.type === 'run_finished' ||
        event.type === 'run_failed' ||
        event.type === 'run_cancelled'
      ) {
        void fetchRuns()
      }
    })
    return () => unsubscribe()
  }, [fetchRuns])

  const displayedRuns = useMemo(() => {
    return runs.filter((run) => {
      if (engineFilter === 'all') return true
      if (engineFilter === 'direct_api') {
        return run.engineMode === 'direct_api' || (run as any).sourceKind === 'token'
      }
      if (engineFilter === 'browser') {
        return run.engineMode === 'browser' || (!run.engineMode && (run as any).sourceKind === 'browser')
      }
      return true
    })
  }, [runs, engineFilter])

  const activeRun = useMemo(
    () => displayedRuns.find((run) => run.runId === selectedRunId) ?? displayedRuns[0] ?? null,
    [displayedRuns, selectedRunId]
  )

  const displayedChannels = useMemo(() => {
    if (!activeRun) return []
    if (!hideEmptyChannels) return activeRun.channels
    const withMessages = activeRun.channels.filter((c) => (c.messagesRead || 0) > 0)
    return withMessages.length > 0 ? withMessages : activeRun.channels
  }, [activeRun, hideEmptyChannels])

  const skippedCount = useMemo(() => {
    if (!activeRun) return 0
    return activeRun.channels.filter((c) => (c.messagesRead || 0) === 0).length
  }, [activeRun])

  const activeChannel = useMemo(() => {
    if (!activeRun) return null
    return (
      displayedChannels.find((channel) => channel.channelId === selectedChannelId) ??
      displayedChannels.find((channel) => (channel.messagesRead || 0) > 0) ??
      displayedChannels[0] ??
      activeRun.channels[0] ??
      null
    )
  }, [activeRun, displayedChannels, selectedChannelId])

  const snippets = useMemo(() => {
    if (!activeRun || !activeChannel) return []
    return (activeRun.snippets ?? []).filter(
      (snippet) => snippet.channelId === activeChannel.channelId
    )
  }, [activeRun, activeChannel])

  const cancelRun = async (): Promise<void> => {
    if (!activeRun) return
    setBusy(true)
    try {
      await window.api.dashboard.cancelScrape({ runId: activeRun.runId, projectId })
      await fetchRuns()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', minHeight: 0 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
          {projectName ? `${projectName} · ` : ''}Scrape run history ({runs.length})
        </span>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as ScrapeRunStatus | 'all')}
          style={{ fontSize: 12, padding: '4px 8px' }}
        >
          <option value="all">All statuses</option>
          <option value="success">Success</option>
          <option value="partial">Partial</option>
          <option value="error">Error</option>
          <option value="stopped">Stopped</option>
        </select>
        <select
          value={triggerFilter}
          onChange={(event) => setTriggerFilter(event.target.value as ScrapeTrigger | 'all')}
          style={{ fontSize: 12, padding: '4px 8px' }}
        >
          <option value="all">All triggers</option>
          <option value="manual">Manual</option>
          <option value="scheduled">Scheduled</option>
        </select>
        <button type="button" className="btn ghost btn-sm" onClick={() => void fetchRuns()}>
          ⟳ Refresh
        </button>
        {activeRun ? (
          <button
            type="button"
            className="btn ghost btn-sm"
            disabled={busy}
            onClick={() => void cancelRun()}
            title="Stop this scrape run"
          >
            ■ Stop
          </button>
        ) : null}
      </div>

      {/* Engine Filter Sub-Tabs */}
      <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
        <button
          type="button"
          onClick={() => {
            setEngineFilter('all')
            setSelectedRunId(null)
          }}
          style={{
            background: engineFilter === 'all' ? 'color-mix(in srgb, var(--accent) 25%, transparent)' : 'transparent',
            border: engineFilter === 'all' ? '1px solid var(--accent)' : '1px solid var(--border)',
            color: engineFilter === 'all' ? 'var(--accent-text)' : 'var(--text-muted)',
            borderRadius: 6,
            padding: '4px 10px',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          All Runs ({runs.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setEngineFilter('direct_api')
            setSelectedRunId(null)
          }}
          style={{
            background: engineFilter === 'direct_api' ? 'color-mix(in srgb, var(--success) 25%, transparent)' : 'transparent',
            border: engineFilter === 'direct_api' ? '1px solid var(--success)' : '1px solid var(--border)',
            color: engineFilter === 'direct_api' ? 'var(--success)' : 'var(--text-muted)',
            borderRadius: 6,
            padding: '4px 10px',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          ⚡ Direct API Runs (
          {runs.filter((r) => r.engineMode === 'direct_api' || (r as any).sourceKind === 'token').length}
          )
        </button>
        <button
          type="button"
          onClick={() => {
            setEngineFilter('browser')
            setSelectedRunId(null)
          }}
          style={{
            background: engineFilter === 'browser' ? 'color-mix(in srgb, var(--info) 25%, transparent)' : 'transparent',
            border: engineFilter === 'browser' ? '1px solid var(--info)' : '1px solid var(--border)',
            color: engineFilter === 'browser' ? 'var(--info)' : 'var(--text-muted)',
            borderRadius: 6,
            padding: '4px 10px',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          🌐 Browser Scraper Runs (
          {
            runs.filter(
              (r) => r.engineMode === 'browser' || (!r.engineMode && (r as any).sourceKind === 'browser')
            ).length
          }
          )
        </button>
      </div>

      <div style={{ display: 'flex', flex: 1, minHeight: 0, gap: 12 }}>
        <div
          style={{
            width: compact ? 260 : 320,
            flexShrink: 0,
            overflowY: 'auto',
            border: '1px solid var(--border)',
            borderRadius: 8,
            background: 'var(--surface-1)',
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 6
          }}
        >
          {displayedRuns.length === 0 ? (
            <div style={{ padding: 18, fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
              No scrape runs matching filter.
            </div>
          ) : (
            displayedRuns.map((run) => {
              const selected = activeRun?.runId === run.runId
              const colors = STATUS_COLOR[run.status]
              return (
                <button
                  key={run.runId}
                  type="button"
                  onClick={() => {
                    setSelectedRunId(run.runId)
                    setSelectedChannelId(null)
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: `1px solid ${selected ? 'var(--info)' : 'var(--border)'}`,
                    background: selected ? 'color-mix(in srgb, var(--info) 10%, transparent)' : 'var(--surface-2)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3
                  }}
                >
                  <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 3,
                          background: colors.bg,
                          color: colors.fg
                        }}
                      >
                        {STATUS_LABEL[run.status]}
                      </span>
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: 3,
                          background:
                            run.engineMode === 'direct_api' || (run as any).sourceKind === 'token'
                              ? 'color-mix(in srgb, var(--success) 20%, transparent)'
                              : 'color-mix(in srgb, var(--info) 20%, transparent)',
                          color:
                            run.engineMode === 'direct_api' || (run as any).sourceKind === 'token'
                              ? 'var(--success)'
                              : 'var(--info)'
                        }}
                      >
                        {run.engineMode === 'direct_api' || (run as any).sourceKind === 'token'
                          ? '⚡ Direct API'
                          : '🌐 Browser'}
                      </span>
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{timeOf(run.ts)}</span>
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>
                    {showProjectColumn ? `${run.projectName} · ` : ''}
                    {run.workspaceName}
                  </span>
                  {(() => {
                    const totalRead =
                      run.messagesRead ??
                      (Array.isArray(run.channels)
                        ? run.channels.reduce((sum, ch) => sum + (ch.messagesRead || 0), 0)
                        : 0)
                    return (
                      <span
                        style={{
                          fontSize: 11,
                          color: 'var(--text-muted)',
                          display: 'flex',
                          justifyContent: 'space-between'
                        }}
                      >
                        <span>
                          {run.trigger} · {run.channelsRead} ch · {totalRead} read
                        </span>
                        <span style={{ color: run.newMessages > 0 ? 'var(--success)' : 'inherit' }}>
                          {run.newMessages > 0 ? `+${run.newMessages}` : '+0'}
                        </span>
                      </span>
                    )
                  })()}
                </button>
              )
            })
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {!activeRun ? (
            <div style={{ padding: 30, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>
              Select a run to inspect what was scraped.
            </div>
          ) : (
            <>
              <div
                style={{
                  display: 'flex',
                  gap: 14,
                  flexWrap: 'wrap',
                  fontSize: 12,
                  padding: '10px 12px',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  background: 'var(--surface-2)'
                }}
              >
                <span>
                  Window:{' '}
                  <b>
                    {activeRun.window.backfillHours}h
                    {activeRun.window.gapSeconds ? ` · gap ${activeRun.window.gapSeconds}s` : ''}
                  </b>
                </span>
                <span>
                  Channels: <b>{activeRun.channelsRead}</b>
                </span>
                <span>
                  Read:{' '}
                  <b>
                    {typeof activeRun.messagesRead === 'number'
                      ? activeRun.messagesRead
                      : activeRun.channels.reduce((sum, ch) => sum + (ch.messagesRead || 0), 0)}
                  </b>
                </span>
                <span>
                  New: <b>{activeRun.newMessages}</b>
                </span>
                <span>
                  Duration: <b>{(activeRun.durationMs / 1000).toFixed(1)}s</b>
                </span>
                <span>
                  Engine:{' '}
                  <b
                    style={{
                      color:
                        activeRun.engineMode === 'direct_api' ||
                        (activeRun as any).sourceKind === 'token'
                          ? 'var(--success)'
                          : 'var(--info)'
                    }}
                  >
                    {activeRun.engineMode === 'direct_api' ||
                    (activeRun as any).sourceKind === 'token'
                      ? '⚡ Direct API (~150ms Zero-DOM)'
                      : '🌐 Browser DOM (Headless View)'}
                  </b>
                </span>
                <span style={{ color: 'var(--text-muted)' }}>Run {activeRun.runId}</span>
              </div>

              {activeRun.error ? (
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--danger)',
                    background: 'color-mix(in srgb, var(--danger) 8%, transparent)',
                    padding: '8px 12px',
                    borderRadius: 6,
                    borderLeft: '4px solid var(--danger)'
                  }}
                >
                  {activeRun.error}
                </div>
              ) : null}

              <div style={{ display: 'flex', gap: 10, minHeight: 0, flex: 1 }}>
                <div
                  style={{
                    width: 260,
                    flexShrink: 0,
                    overflowY: 'auto',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '2px 4px 6px',
                      borderBottom: '1px solid var(--border)'
                    }}
                  >
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em'
                      }}
                    >
                      Channels ({displayedChannels.length})
                    </span>
                    {skippedCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => setHideEmptyChannels((prev) => !prev)}
                        title={
                          hideEmptyChannels
                            ? `Show ${skippedCount} skipped channels`
                            : 'Hide 0-message skipped channels'
                        }
                        style={{
                          background: hideEmptyChannels
                            ? 'color-mix(in srgb, var(--accent) 15%, transparent)'
                            : 'var(--border)',
                          border: `1px solid ${
                            hideEmptyChannels
                              ? 'color-mix(in srgb, var(--accent) 35%, transparent)'
                              : 'var(--border)'
                          }`,
                          color: hideEmptyChannels ? 'var(--accent-text)' : 'var(--text-secondary)',
                          borderRadius: 4,
                          padding: '2px 6px',
                          fontSize: 10,
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.12s ease'
                        }}
                      >
                        {hideEmptyChannels ? `+${skippedCount} skipped` : 'Hide 0-read'}
                      </button>
                    ) : null}
                  </div>
                  {displayedChannels.length === 0 ? (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: 8 }}>
                      No channels with messages in this run.
                    </div>
                  ) : (
                    displayedChannels.map((channel) => {
                      const selected = activeChannel?.channelId === channel.channelId
                      const channelEngine =
                        channel.engineMode ??
                        activeRun.engineMode ??
                        ((activeRun as any).sourceKind === 'token' ? 'direct_api' : 'browser')
                      const isDirect = channelEngine === 'direct_api'

                      return (
                        <button
                          key={channel.channelId}
                          type="button"
                          onClick={() => setSelectedChannelId(channel.channelId)}
                          style={{
                            textAlign: 'left',
                            padding: '7px 9px',
                            borderRadius: 6,
                            border: `1px solid ${selected ? 'var(--info)' : 'var(--surface-2)'}`,
                            background: selected ? 'color-mix(in srgb, var(--info) 12%, transparent)' : 'var(--surface-2)',
                            cursor: 'pointer',
                            color: 'var(--text)',
                            fontSize: 12,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 3,
                            transition: 'all 0.1s ease'
                          }}
                        >
                          <span
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}
                          >
                            <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                              <span>
                                {channel.kind === 'dm'
                                  ? '💬'
                                  : channel.kind === 'private'
                                    ? '🔒'
                                    : '#'}
                              </span>
                              <span style={{ color: selected ? 'var(--info)' : 'var(--text)' }}>
                                {channel.channelName}
                              </span>
                            </span>
                            <span
                              style={{
                                color: (channel.messagesRead || 0) > 0 ? 'var(--success)' : 'var(--text-muted)',
                                fontSize: 11,
                                fontWeight: 600
                              }}
                            >
                              {channel.messagesRead} read
                              {channel.newMessages > 0 ? ` (+${channel.newMessages})` : ''}
                            </span>
                          </span>
                          <span
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: 10,
                              color: 'var(--text-muted)'
                            }}
                          >
                            <span>
                              {channelKindLabel(channel.kind)} · {channel.status}
                              {channel.skippedReason ? ` · ${channel.skippedReason}` : ''}
                            </span>
                            <span
                              style={{
                                fontSize: 9,
                                fontWeight: 700,
                                padding: '1px 5px',
                                borderRadius: 3,
                                background: isDirect
                                  ? 'color-mix(in srgb, var(--success) 15%, transparent)'
                                  : 'color-mix(in srgb, var(--info) 15%, transparent)',
                                color: isDirect ? 'var(--success)' : 'var(--info)'
                              }}
                            >
                              {isDirect ? '⚡ Direct API' : '🌐 Browser DOM'}
                            </span>
                          </span>
                        </button>
                      )
                    })
                  )}
                </div>

                <div
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase'
                    }}
                  >
                    People ({activeRun.people.length})
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {activeRun.people.length === 0 ? (
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No messages captured.</span>
                    ) : (
                      activeRun.people.map((person) => (
                        <span
                          key={person.name}
                          style={{
                            fontSize: 11,
                            padding: '2px 8px',
                            borderRadius: 12,
                            background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                            border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
                            color: 'var(--accent-text)'
                          }}
                        >
                          {person.name} · {person.messages}
                        </span>
                      ))
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <span>
                      Messages {activeChannel ? `· #${activeChannel.channelName}` : ''}
                    </span>
                    {activeChannel && (activeChannel.messagesRead || 0) > 0 && (
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 3,
                          background:
                            (activeChannel.engineMode ?? activeRun?.engineMode) === 'direct_api'
                              ? 'color-mix(in srgb, var(--success) 15%, transparent)'
                              : 'color-mix(in srgb, var(--info) 15%, transparent)',
                          color:
                            (activeChannel.engineMode ?? activeRun?.engineMode) === 'direct_api'
                              ? 'var(--success)'
                              : 'var(--info)'
                        }}
                      >
                        {(activeChannel.engineMode ?? activeRun?.engineMode) === 'direct_api'
                          ? '⚡ Direct API (~150ms)'
                          : '🌐 Browser DOM'}
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      flex: 1,
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6
                    }}
                  >
                    {snippets.length === 0 ? (
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        No snippets for this channel in this run.
                      </div>
                    ) : (
                      snippets.map((snippet, index) => (
                        <div
                          key={`${snippet.channelId}-${snippet.ts}-${index}`}
                          style={{
                            padding: '8px 10px',
                            borderRadius: 6,
                            background: 'var(--surface-2)',
                            border: '1px solid var(--border)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                            <b style={{ fontSize: 12, color: 'var(--text)' }}>{snippet.sender}</b>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{snippet.ts}</span>
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                            {snippet.snippet}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

interface RunLogsModalProps {
  open: boolean
  projectId: string
  projectName: string
  onClose: () => void
}

export function RunLogsModal({
  open,
  projectId,
  projectName,
  onClose
}: RunLogsModalProps): React.JSX.Element | null {
  if (!open) return null
  return (
    <div
      className="platform-settings-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      style={{ zIndex: 1200 }}
    >
      <div
        className="platform-settings-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Scrape logs"
        style={{
          width: '98%',
          maxWidth: 1440,
          height: '92vh',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--surface-1)',
          borderRadius: 12,
          border: '1px solid var(--border)',
          padding: 16,
          gap: 12
        }}
      >
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, color: 'var(--text)' }}>Scrape logs</h2>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{projectName}</div>
          </div>
          <button type="button" className="btn ghost btn-sm" onClick={onClose}>
            ✕ Close
          </button>
        </header>
        <div style={{ flex: 1, minHeight: 0 }}>
          <ScrapeLogExplorer projectId={projectId} projectName={projectName} />
        </div>
      </div>
    </div>
  )
}
