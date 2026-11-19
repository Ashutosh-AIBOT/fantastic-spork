// All useState of the Slack control page (tab, channel permission sets, schedule, feedback). One job: hold state.
import { useState } from 'react'
import type { ProjectSource, ProjectSourceChannel, ProjectSourceSelectionMode } from '../../../../../../shared/dashboard-contract'
import { type ControlTab } from './helpers'

export function useControlState(source: ProjectSource) {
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

  return { activeTab, setActiveTab, channels, setChannels, selectedDashboard, setSelectedDashboard, selectedAgentRead, setSelectedAgentRead, selectedAgentWrite, setSelectedAgentWrite, selectedAutoReply, setSelectedAutoReply, channelSearch, setChannelSearch, selectionMode, setSelectionMode, channelsLoading, setChannelsLoading, savingChannels, setSavingChannels, channelsError, setChannelsError, scheduleEnabled, setScheduleEnabled, intervalMinutes, setIntervalMinutes, engineMode, setEngineMode, savingSchedule, setSavingSchedule, manualSyncing, setManualSyncing, syncFeedback, setSyncFeedback }
}

export type ControlState = ReturnType<typeof useControlState>
