// State for the channel list: channels, the four permission sets and selection mode.
import { useCallback, useEffect, useState } from 'react'
import type {
  ProjectSource,
  ProjectSourceChannel,
  ProjectSourceSelectionMode
} from '../../../../../shared/dashboard-contract'

const dashIds = (list: ProjectSourceChannel[]): Set<string> =>
  new Set(list.filter((c) => c.enabled !== false).map((c) => c.id))
const readIds = (list: ProjectSourceChannel[]): Set<string> =>
  new Set(list.filter((c) => c.agentRead !== false).map((c) => c.id))
const writeIds = (list: ProjectSourceChannel[]): Set<string> =>
  new Set(list.filter((c) => c.agentWrite === true).map((c) => c.id))
const replyIds = (list: ProjectSourceChannel[]): Set<string> =>
  new Set(list.filter((c) => c.autoReply === true).map((c) => c.id))

export function useChannelSelection(source: ProjectSource) {
  const [channels, setChannels] = useState<ProjectSourceChannel[]>(source.channels ?? [])
  // 4-tier stacked permissions sets
  const [selectedDashboard, setSelectedDashboard] = useState<Set<string>>(() =>
    dashIds(source.channels ?? [])
  )
  const [selectedAgentRead, setSelectedAgentRead] = useState<Set<string>>(() =>
    readIds(source.channels ?? [])
  )
  const [selectedAgentWrite, setSelectedAgentWrite] = useState<Set<string>>(() =>
    writeIds(source.channels ?? [])
  )
  const [selectedAutoReply, setSelectedAutoReply] = useState<Set<string>>(() =>
    replyIds(source.channels ?? [])
  )
  const [selectionMode, setSelectionMode] = useState<ProjectSourceSelectionMode>(
    source.selectionMode ?? 'include'
  )

  const applyChannels = useCallback((list: ProjectSourceChannel[]): void => {
    setChannels(list)
    setSelectedDashboard(dashIds(list))
    setSelectedAgentRead(readIds(list))
    setSelectedAgentWrite(writeIds(list))
    setSelectedAutoReply(replyIds(list))
  }, [])

  // Sync state if source changes
  useEffect(() => {
    applyChannels(source.channels ?? [])
    setSelectionMode(source.selectionMode ?? 'include')
  }, [source, applyChannels])

  return {
    channels,
    selectedDashboard,
    setSelectedDashboard,
    selectedAgentRead,
    setSelectedAgentRead,
    selectedAgentWrite,
    setSelectedAgentWrite,
    selectedAutoReply,
    setSelectedAutoReply,
    selectionMode,
    applyChannels
  }
}
