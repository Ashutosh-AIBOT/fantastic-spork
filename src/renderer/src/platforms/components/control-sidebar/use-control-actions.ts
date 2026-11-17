// Handlers of the control sidebar: scan, save channels, save schedule, sync now, bulk toggle.
import type { ProjectSourceChannel } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'
import type { ControlState, PlatformControlSidebarProps } from './types'
import { useChannelFilter } from './use-channel-filter'

type Args = Pick<PlatformControlSidebarProps, 'project' | 'source' | 'onSaved'> & { s: ControlState }

export function useControlActions({ project, source, onSaved, s }: Args) {
  const syncNow = useDashboardStore((st) => st.syncNow)
  const updateSource = useDashboardStore((st) => st.updateSource)
  const loadSnapshot = useDashboardStore((st) => st.loadSnapshot)
  const discoverSourceChannels = useDashboardStore((st) => st.discoverSourceChannels)
  const { channels, setSyncFeedback, setChannelsError } = s

  const handleRefreshChannels = async (): Promise<void> => {
    s.setChannelsLoading(true)
    setChannelsError(null)
    try {
      const res = await discoverSourceChannels({ projectId: project.id, sourceId: source.id })
      if (res.channels) {
        s.applyChannels(res.channels)
        setSyncFeedback(`Discovered ${res.channels.length} channels.`)
        setTimeout(() => setSyncFeedback(null), 3000)
      }
    } catch (err) {
      setChannelsError(err instanceof Error ? err.message : 'Failed to discover channels')
    } finally {
      s.setChannelsLoading(false)
    }
  }

  const handleSaveChannels = async (): Promise<void> => {
    s.setSavingChannels(true)
    setChannelsError(null)
    try {
      const updatedChannels: ProjectSourceChannel[] = channels.map((c) => ({
        ...c,
        enabled: s.selectedDashboard.has(c.id),
        agentRead: s.selectedAgentRead.has(c.id),
        agentWrite: s.selectedAgentWrite.has(c.id),
        autoReply: s.selectedAutoReply.has(c.id)
      }))
      await updateSource({
        projectId: project.id,
        sourceId: source.id,
        patch: {
          channels: updatedChannels,
          selectionMode: s.selectionMode,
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
      s.setSavingChannels(false)
    }
  }

  const handleSaveSchedule = async (
    enabled: boolean,
    interval: number,
    engine: 'direct_api' | 'browser'
  ): Promise<void> => {
    s.setSavingSchedule(true)
    s.setScheduleEnabled(enabled)
    s.setIntervalMinutes(interval)
    s.setScrapeEngine(engine)
    try {
      await updateSource({
        projectId: project.id,
        sourceId: source.id,
        patch: {
          scheduleEnabled: enabled,
          scheduleIntervalMinutes: interval as any,
          engineMode: engine as any
        }
      })
      await loadSnapshot()
      onSaved?.()
      setSyncFeedback('Schedule updated.')
      setTimeout(() => setSyncFeedback(null), 2500)
    } catch (err) {
      setChannelsError(err instanceof Error ? err.message : 'Failed to save schedule')
    } finally {
      s.setSavingSchedule(false)
    }
  }

  const handleTriggerSync = async (): Promise<void> => {
    s.setIsSyncing(true)
    try {
      await syncNow(project.id)
      setSyncFeedback('Sync initiated.')
      setTimeout(() => setSyncFeedback(null), 3000)
    } catch (err) {
      setChannelsError(err instanceof Error ? err.message : 'Sync failed')
    } finally {
      s.setIsSyncing(false)
    }
  }

  const { filteredChannels, toggleAllVisible } = useChannelFilter(s)

  return {
    handleRefreshChannels,
    handleSaveChannels,
    handleSaveSchedule,
    handleTriggerSync,
    toggleAllVisible,
    filteredChannels
  }
}
