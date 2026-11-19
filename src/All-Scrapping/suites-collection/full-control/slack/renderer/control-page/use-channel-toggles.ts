// Handlers of the Slack control page that only change the four permission sets (toggle one, select all, clear all).
import type { Dispatch, SetStateAction } from 'react'
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'
import type { ControlState } from './use-control-state'

const flip = (set: Dispatch<SetStateAction<Set<string>>>, id: string) =>
  set((prev) => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

export function useChannelToggles(channels: ProjectSourceChannel[], s: ControlState) {
  const { setSelectedDashboard, setSelectedAgentRead, setSelectedAgentWrite, setSelectedAutoReply } = s
  const all = () => new Set(channels.map((c) => c.id))
  return {
    toggleDashboard: (id: string) => flip(setSelectedDashboard, id),
    toggleAgentRead: (id: string) => flip(setSelectedAgentRead, id),
    toggleAgentWrite: (id: string) => flip(setSelectedAgentWrite, id),
    toggleAutoReply: (id: string) => flip(setSelectedAutoReply, id),
    clearAllPermissions: () => {
      setSelectedDashboard(new Set())
      setSelectedAgentRead(new Set())
      setSelectedAgentWrite(new Set())
      setSelectedAutoReply(new Set())
    },
    selectAllDashboard: () => setSelectedDashboard(all()),
    selectAllAgentRead: () => setSelectedAgentRead(all()),
    selectAllAgentWrite: () => setSelectedAgentWrite(all()),
    selectAllAutoReply: () => setSelectedAutoReply(all())
  }
}
