// Save and sync handlers of the Teams control page: save channels, update schedule, switch engine, scrape now.
import type { ControlStoreActions } from '../../../../../../components/kit'
import type { DashboardProject, ProjectSource, ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'
import type { ControlState } from './use-control-state'

export function useControlActions(project: DashboardProject, source: ProjectSource, onSaved: (() => void) | undefined, store: ControlStoreActions, s: ControlState) {
  const { syncNow, updateSource, loadSnapshot } = store
  const { channels, selectedDashboard, selectedAgentRead, selectedAgentWrite, selectedAutoReply, selectionMode, setSavingChannels, setChannelsError, setSyncFeedback, setSavingSchedule, setScheduleEnabled, setIntervalMinutes, setEngineMode, setManualSyncing } = s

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

  return { handleSaveChannels, handleUpdateSchedule, handleUpdateEngineMode, handleManualScrapeNow }
}
