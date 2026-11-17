// All state of the control sidebar: tab, search, feedback, channel selection and schedule.
import { useState } from 'react'
import type { ProjectSource } from '../../../../../shared/dashboard-contract'
import type { ControlTab } from './types'
import { useChannelSelection } from './use-channel-selection'
import { useScheduleState } from './use-schedule-state'

export function useControlState(source: ProjectSource) {
  const [activeTab, setActiveTab] = useState<ControlTab>('channels')
  const [channelSearch, setChannelSearch] = useState('')
  const [channelsLoading, setChannelsLoading] = useState(false)
  const [savingChannels, setSavingChannels] = useState(false)
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null)
  const [channelsError, setChannelsError] = useState<string | null>(null)
  const selection = useChannelSelection(source)
  const schedule = useScheduleState(source)

  return {
    activeTab,
    setActiveTab,
    channelSearch,
    setChannelSearch,
    channelsLoading,
    setChannelsLoading,
    savingChannels,
    setSavingChannels,
    syncFeedback,
    setSyncFeedback,
    channelsError,
    setChannelsError,
    ...selection,
    ...schedule
  }
}
