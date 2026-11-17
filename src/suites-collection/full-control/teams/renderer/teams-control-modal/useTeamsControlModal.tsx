import { ControlTab } from './parts'
// State and derived values of TeamsControlModal. The blocks only draw.
import { useEffect, useMemo, useState } from 'react'
import type { ProjectSourceChannel, ProjectSourceSelectionMode } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../../../renderer/src/hooks/useDashboard'
import { TeamsControlModalProps } from './parts'

export function useTeamsControlModal(props: TeamsControlModalProps) {
  const {
  open,
  onClose,
  project,
  source,
  onSaved
} = props
  const syncNow = useDashboardStore((s) => s.syncNow)
  const updateSource = useDashboardStore((s) => s.updateSource)
  const loadSnapshot = useDashboardStore((s) => s.loadSnapshot)

  const [activeTab, setActiveTab] = useState<ControlTab>('channels')

  // Channels 4-tier stacked permissions state
  const [channels, setChannels] = useState<ProjectSourceChannel[]>([])
  const [selectedDashboard, setSelectedDashboard] = useState<Set<string>>(new Set())
  const [selectedAgentRead, setSelectedAgentRead] = useState<Set<string>>(new Set())
  const [selectedAgentWrite, setSelectedAgentWrite] = useState<Set<string>>(new Set())
  const [selectedAutoReply, setSelectedAutoReply] = useState<Set<string>>(new Set())
  const [channelSearch, setChannelSearch] = useState('')
  const [selectionMode, setSelectionMode] = useState<ProjectSourceSelectionMode>(
    source.selectionMode ?? 'include'
  )
  const [channelsLoading, setChannelsLoading] = useState(false)
  const [savingChannels, setSavingChannels] = useState(false)
  const [channelsError, setChannelsError] = useState<string | null>(null)

  // Schedules state
  const [scheduleEnabled, setScheduleEnabled] = useState(source.scheduleEnabled ?? true)
  const [intervalMinutes, setIntervalMinutes] = useState<number>(
    source.scheduleIntervalMinutes ?? 0.333
  )
  const [engineMode, setEngineMode] = useState<'direct_api' | 'browser'>(
    source.engineMode ?? 'direct_api'
  )
  const [savingSchedule, setSavingSchedule] = useState(false)
  const [manualSyncing, setManualSyncing] = useState(false)
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let alive = true
    setChannelsLoading(true)
    setChannelsError(null)
    setSelectionMode(source.selectionMode ?? 'include')
    setScheduleEnabled(source.scheduleEnabled ?? true)
    setIntervalMinutes(source.scheduleIntervalMinutes ?? 0.333)
    setEngineMode(source.engineMode ?? 'direct_api')

    const isTeams = (c: any) =>
      !String(c.id || '').startsWith('C') &&
      !String(c.id || '').startsWith('U') &&
      !String(c.name || '').startsWith('#') &&
      c.messageCount !== 0 &&
      c.hasMessages !== false

    const initialSourceChannels = (source.channels ?? []).filter(isTeams)
    const existing = new Map(initialSourceChannels.map((c) => [c.id, c]))
    const dashSet = new Set<string>()
    const agentReadSet = new Set<string>()
    const agentWriteSet = new Set<string>()
    const autoReplySet = new Set<string>()
    for (const c of initialSourceChannels) {
      if (c.enabled === true) dashSet.add(c.id)
      if (c.agentRead === true) agentReadSet.add(c.id)
      if (c.agentWrite === true) agentWriteSet.add(c.id)
      if (c.autoReply === true) autoReplySet.add(c.id)
    }
    setSelectedDashboard(dashSet)
    setSelectedAgentRead(agentReadSet)
    setSelectedAgentWrite(agentWriteSet)
    setSelectedAutoReply(autoReplySet)

    void window.api.dashboard
      .discoverSourceChannels({
        projectId: project.id,
        sourceId: source.id,
        platform: 'teams',
        profileId: source.profileId,
        workspaceId: source.workspaceId
      })
      .then((result) => {
        if (!alive) return
        if (result.error) setChannelsError(result.error)
        const validDiscovered = (result.channels || []).filter(isTeams)
        if (validDiscovered.length === 0) {
          setChannels(initialSourceChannels)
          return
        }
        setChannels(
          validDiscovered.map((channel) => {
            const previous = existing.get(channel.id)
            return {
              ...channel,
              enabled: previous ? previous.enabled === true : false,
              agentRead: previous ? previous.agentRead === true : false,
              agentWrite: previous ? previous.agentWrite === true : false,
              autoReply: previous ? previous.autoReply === true : false
            }
          })
        )
      })
      .catch((err) => {
        if (!alive) return
        setChannelsError(err instanceof Error ? err.message : 'Teams discovery failed')
        setChannels(initialSourceChannels)
      })
      .finally(() => {
        if (alive) setChannelsLoading(false)
      })

    return () => {
      alive = false
    }
  }, [open, project.id, source])

  // Suspend underlying WebContentsView when modal is open to prevent occlusion
  useEffect(() => {
    if (open) {
      void window.api?.profiles?.setEmbedVisible?.(false)
      return () => {
        void window.api?.profiles?.setEmbedVisible?.(true)
      }
    }
    return undefined
  }, [open])

  const filteredChannels = useMemo(() => {
    const q = channelSearch.trim().toLowerCase()
    if (!q) return channels
    return channels.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
  }, [channels, channelSearch])

  const grouped = useMemo(() => {
    const channelsList: ProjectSourceChannel[] = []
    const dms: ProjectSourceChannel[] = []
    for (const channel of filteredChannels) {
      if (channel.isDm || channel.kind === 'dm') dms.push(channel)
      else channelsList.push(channel)
    }
    return { channelsList, dms }
  }, [filteredChannels])


  const toggleDashboard = (id: string) => {
    setSelectedDashboard((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAgentRead = (id: string) => {
    setSelectedAgentRead((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAgentWrite = (id: string) => {
    setSelectedAgentWrite((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAutoReply = (id: string) => {
    setSelectedAutoReply((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const clearAllPermissions = () => {
    setSelectedDashboard(new Set())
    setSelectedAgentRead(new Set())
    setSelectedAgentWrite(new Set())
    setSelectedAutoReply(new Set())
  }

  const selectAllDashboard = () => {
    setSelectedDashboard(new Set(channels.map((c) => c.id)))
  }

  const handleSaveChannels = async () => {
    setSavingChannels(true)
    try {
      const updatedChannels: ProjectSourceChannel[] = channels.map((channel) => ({
        ...channel,
        enabled: selectedDashboard.has(channel.id),
        agentRead: selectedAgentRead.has(channel.id),
        agentWrite: selectedAgentWrite.has(channel.id),
        autoReply: selectedAutoReply.has(channel.id)
      }))

      await updateSource({
        projectId: project.id,
        sourceId: source.id,
        patch: {
          platform: 'teams',
          workspaceName: source.workspaceName || 'Microsoft Teams',
          channels: updatedChannels,
          selectionMode,
          channelsReviewedAt: new Date().toISOString()
        }
      })
      await loadSnapshot()
      onSaved?.()
      setSyncFeedback('Teams permissions saved successfully.')
      setTimeout(() => setSyncFeedback(null), 3000)
    } catch (err) {
      setChannelsError(err instanceof Error ? err.message : 'Failed to save Teams permissions')
    } finally {
      setSavingChannels(false)
    }
  }

  const handleUpdateSchedule = async (enabled: boolean, interval: number) => {
    setSavingSchedule(true)
    setScheduleEnabled(enabled)
    setIntervalMinutes(interval)
    try {
      await updateSource({
        projectId: project.id,
        sourceId: source.id,
        patch: {
          scheduleEnabled: enabled,
          scheduleIntervalMinutes: interval as any
        }
      })
      await loadSnapshot()
      onSaved?.()
      setSyncFeedback('Schedule settings updated.')
      setTimeout(() => setSyncFeedback(null), 3000)
    } catch (err) {
      setSyncFeedback(err instanceof Error ? err.message : 'Failed to update schedule')
    } finally {
      setSavingSchedule(false)
    }
  }

  const handleUpdateEngineMode = async (mode: 'direct_api' | 'browser') => {
    setEngineMode(mode)
    try {
      await updateSource({
        projectId: project.id,
        sourceId: source.id,
        patch: { engineMode: mode }
      })
      await loadSnapshot()
      onSaved?.()
      setSyncFeedback(
        `Engine switched to ${mode === 'direct_api' ? '⚡ Direct API / Rapid Ingestion' : '🌐 Browser DOM'}.`
      )
      setTimeout(() => setSyncFeedback(null), 3500)
    } catch (err) {
      setSyncFeedback(err instanceof Error ? err.message : 'Failed to update engine mode')
    }
  }

  const handleManualScrapeNow = async () => {
    setManualSyncing(true)
    setSyncFeedback('Scraping initiated across Teams channels & chats…')
    try {
      await syncNow(project.id)
      await loadSnapshot()
      setSyncFeedback('Teams scrape finished. Dashboard updated!')
      setTimeout(() => setSyncFeedback(null), 4000)
    } catch (err) {
      setSyncFeedback(err instanceof Error ? err.message : 'Teams scrape encountered an issue.')
    } finally {
      setManualSyncing(false)
    }
  }

  const renderGroup = (
    label: string,
    items: ProjectSourceChannel[],
    emptyMessage: string
  ) => {
    if (items.length === 0) {
      return (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
            {label} (0)
          </div>
          <div style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic', padding: '6px 0' }}>
            {emptyMessage}
          </div>
        </div>
      )
    }

    return (
      <div style={{ marginTop: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>{label} ({items.length})</span>
        </div>

        <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.08)', background: 'rgba(255, 255, 255, 0.02)' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(220px, 1fr) 125px 125px 125px 125px',
              padding: '8px 16px',
              background: 'rgba(255, 255, 255, 0.04)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              fontSize: 11,
              fontWeight: 700,
              color: '#94a3b8',
              letterSpacing: '0.04em'
            }}
          >
            <div>Channel / Chat</div>
            <div style={{ textAlign: 'center' }}>📊 Dashboard Scrape</div>
            <div style={{ textAlign: 'center' }}>🤖 Agent Read</div>
            <div style={{ textAlign: 'center' }}>✍️ Agent Write</div>
            <div style={{ textAlign: 'center' }} title="Real-time automated reply in 1-on-1 chats and when mentioned">
              ⚡ Auto-Reply
            </div>
          </div>

          <div style={{ maxHeight: 300, overflowY: 'auto' }}>
            {items.map((channel) => {
              const isDash = selectedDashboard.has(channel.id)
              const isRead = selectedAgentRead.has(channel.id)
              const isWrite = selectedAgentWrite.has(channel.id)
              const isAutoReply = selectedAutoReply.has(channel.id)
              return (
                <div
                  key={channel.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(220px, 1fr) 125px 125px 125px 125px',
                    padding: '10px 16px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                    alignItems: 'center',
                    background: isDash || isRead || isWrite || isAutoReply ? 'rgba(99, 102, 241, 0.04)' : 'transparent'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, color: channel.isDm ? '#38bdf8' : '#818cf8' }}>
                      {channel.isDm ? '💬' : '👥'}
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc' }}>
                      {channel.name}
                    </span>
                  </div>

                  {/* Dashboard Scrape */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <input
                      type="checkbox"
                      checked={isDash}
                      onChange={() => toggleDashboard(channel.id)}
                      style={{ cursor: 'pointer', accentColor: '#6366f1' }}
                    />
                  </div>

                  {/* Agent Read */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <input
                      type="checkbox"
                      checked={isRead}
                      onChange={() => toggleAgentRead(channel.id)}
                      style={{ cursor: 'pointer', accentColor: '#10b981' }}
                    />
                  </div>

                  {/* Agent Write */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <input
                      type="checkbox"
                      checked={isWrite}
                      onChange={() => toggleAgentWrite(channel.id)}
                      style={{ cursor: 'pointer', accentColor: '#f59e0b' }}
                    />
                  </div>

                  {/* Auto-Reply */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <input
                      type="checkbox"
                      checked={isAutoReply}
                      onChange={() => toggleAutoReply(channel.id)}
                      style={{ cursor: 'pointer', accentColor: '#06b6d4' }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return { open, onClose, project, source, onSaved, activeTab, setActiveTab, channels, setChannels, selectedDashboard, setSelectedDashboard, selectedAgentRead, setSelectedAgentRead, selectedAgentWrite, setSelectedAgentWrite, selectedAutoReply, setSelectedAutoReply, channelSearch, setChannelSearch, selectionMode, setSelectionMode, channelsLoading, setChannelsLoading, savingChannels, setSavingChannels, channelsError, setChannelsError, scheduleEnabled, setScheduleEnabled, intervalMinutes, setIntervalMinutes, engineMode, setEngineMode, savingSchedule, setSavingSchedule, manualSyncing, setManualSyncing, syncFeedback, setSyncFeedback, syncNow, updateSource, loadSnapshot, filteredChannels, grouped, toggleDashboard, toggleAgentRead, toggleAgentWrite, toggleAutoReply, clearAllPermissions, selectAllDashboard, handleSaveChannels, handleUpdateSchedule, handleUpdateEngineMode, handleManualScrapeNow, renderGroup }
}

export type TeamsControlModalCtx = ReturnType<typeof useTeamsControlModal>
