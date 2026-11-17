// All state and handlers of WorkspaceControlModal. The tabs read what they need from this one object.
import { useEffect, useMemo, useState } from 'react'
import type { DashboardProject, ProjectSource, ProjectSourceChannel, ProjectSourceSelectionMode } from '../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../../renderer/src/hooks/useDashboard'
import { type ControlTab } from './helpers'


export interface WorkspaceControlModalProps {
  open: boolean
  onClose: () => void
  project: DashboardProject
  source: ProjectSource
  onSaved?: () => void
}

export function useControlModal(props: WorkspaceControlModalProps) {
  const { open, onClose, project, source, onSaved } = props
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

    const existing = new Map((source.channels ?? []).map((c) => [c.id, c]))
    const dashSet = new Set<string>()
    const agentReadSet = new Set<string>()
    const agentWriteSet = new Set<string>()
    const autoReplySet = new Set<string>()
    for (const c of source.channels ?? []) {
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
        platform: 'slack',
        profileId: source.profileId,
        workspaceId: source.workspaceId
      })
      .then((result) => {
        if (!alive) return
        if (result.error) setChannelsError(result.error)
        if (result.channels.length === 0) {
          setChannels(source.channels ?? [])
          return
        }
        setChannels(
          result.channels.map((channel) => {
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
        setChannelsError(err instanceof Error ? err.message : 'Channel discovery failed')
        setChannels(source.channels ?? [])
      })
      .finally(() => {
        if (alive) setChannelsLoading(false)
      })

    return () => {
      alive = false
    }
  }, [open, project.id, source])

  const filteredChannels = useMemo(() => {
    const q = channelSearch.trim().toLowerCase()
    if (!q) return channels
    return channels.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
  }, [channels, channelSearch])

  const grouped = useMemo(() => {
    const publicChannels: ProjectSourceChannel[] = []
    const privateChannels: ProjectSourceChannel[] = []
    const dms: ProjectSourceChannel[] = []
    for (const channel of filteredChannels) {
      if (channel.isDm || channel.kind === 'dm') dms.push(channel)
      else if (channel.isPrivate || channel.kind === 'private') privateChannels.push(channel)
      else publicChannels.push(channel)
    }
    return { publicChannels, privateChannels, dms }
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

  const selectAllAgentRead = () => {
    setSelectedAgentRead(new Set(channels.map((c) => c.id)))
  }

  const selectAllAgentWrite = () => {
    setSelectedAgentWrite(new Set(channels.map((c) => c.id)))
  }

  const selectAllAutoReply = () => {
    setSelectedAutoReply(new Set(channels.map((c) => c.id)))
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
          channels: updatedChannels,
          selectionMode,
          channelsReviewedAt: new Date().toISOString()
        }
      })
      await loadSnapshot()
      onSaved?.()
      setSyncFeedback('Channel permissions saved successfully.')
      setTimeout(() => setSyncFeedback(null), 3000)
    } catch (err) {
      setChannelsError(err instanceof Error ? err.message : 'Failed to save channels')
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
        patch: {
          engineMode: mode
        }
      })
      await loadSnapshot()
      onSaved?.()
      setSyncFeedback(
        `Engine switched to ${mode === 'direct_api' ? '⚡ Direct API' : '🌐 Browser DOM'}.`
      )
      setTimeout(() => setSyncFeedback(null), 3500)
    } catch (err) {
      setSyncFeedback(err instanceof Error ? err.message : 'Failed to update engine mode')
    }
  }

  const handleManualScrapeNow = async () => {
    setManualSyncing(true)
    setSyncFeedback('Scraping initiated across selected channels…')
    try {
      await syncNow(project.id)
      await loadSnapshot()
      setSyncFeedback('Scrape finished. Dashboard updated!')
      setTimeout(() => setSyncFeedback(null), 4000)
    } catch (err) {
      setSyncFeedback(err instanceof Error ? err.message : 'Scrape encountered an issue.')
    } finally {
      setManualSyncing(false)
    }
  }


  return { open, onClose, project, source, onSaved, syncNow, updateSource, loadSnapshot, activeTab, setActiveTab, channels, setChannels, selectedDashboard, setSelectedDashboard, selectedAgentRead, setSelectedAgentRead, selectedAgentWrite, setSelectedAgentWrite, selectedAutoReply, setSelectedAutoReply, channelSearch, setChannelSearch, selectionMode, setSelectionMode, channelsLoading, setChannelsLoading, savingChannels, setSavingChannels, channelsError, setChannelsError, scheduleEnabled, setScheduleEnabled, intervalMinutes, setIntervalMinutes, engineMode, setEngineMode, savingSchedule, setSavingSchedule, manualSyncing, setManualSyncing, syncFeedback, setSyncFeedback, filteredChannels, grouped, toggleDashboard, toggleAgentRead, toggleAgentWrite, toggleAutoReply, clearAllPermissions, selectAllDashboard, selectAllAgentRead, selectAllAgentWrite, selectAllAutoReply, handleSaveChannels, handleUpdateSchedule, handleUpdateEngineMode, handleManualScrapeNow }
}

export type WorkspaceControlModalCtx = ReturnType<typeof useControlModal>
