// Effect of the WhatsApp control page: when it opens, reset the form from the source and discover the WhatsApp chats.
import { useEffect } from 'react'
import type { DashboardProject, ProjectSource } from '../../../../../../shared/dashboard-contract'
import { isWhatsApp } from './helpers'
import type { ControlState } from './use-control-state'

export function useChannelDiscovery(open: boolean, project: DashboardProject, source: ProjectSource, s: ControlState): void {
  const { setChannels, setSelectedDashboard, setSelectedAgentRead, setSelectedAgentWrite, setSelectedAutoReply, setSelectionMode, setChannelsLoading, setChannelsError, setScheduleEnabled, setIntervalMinutes, setEngineMode } = s
  useEffect(() => {
    if (!open) return
    let alive = true
    setChannelsLoading(true)
    setChannelsError(null)
    setSelectionMode(source.selectionMode ?? 'include')
    setScheduleEnabled(source.scheduleEnabled ?? true)
    setIntervalMinutes(source.scheduleIntervalMinutes ?? 0.333)
    setEngineMode(source.engineMode ?? 'direct_api')

    const initialSourceChannels = (source.channels ?? []).filter(isWhatsApp)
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
        platform: 'whatsapp',
        profileId: source.profileId,
        workspaceId: source.workspaceId
      })
      .then((result) => {
        if (!alive) return
        if (result.error) setChannelsError(result.error)
        const validDiscovered = (result.channels || []).filter(isWhatsApp)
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
        setChannelsError(err instanceof Error ? err.message : 'WhatsApp discovery failed')
        setChannels(initialSourceChannels)
      })
      .finally(() => {
        if (alive) setChannelsLoading(false)
      })

    return () => {
      alive = false
    }
  }, [open, project.id, source])
}
