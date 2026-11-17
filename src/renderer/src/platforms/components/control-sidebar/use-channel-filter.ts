// Search-filtered channel list and the bulk "toggle all visible" action for the four switches.
import { useMemo } from 'react'
import type { ControlState } from './types'

export function useChannelFilter(s: ControlState) {
  const { channels, channelSearch } = s

  const filteredChannels = useMemo(() => {
    if (!channelSearch.trim()) return channels
    const query = channelSearch.toLowerCase()
    return channels.filter(
      (c) => c.name.toLowerCase().includes(query) || (c.topic && c.topic.toLowerCase().includes(query))
    )
  }, [channels, channelSearch])

  const toggleAllVisible = (field: 'dash' | 'read' | 'write' | 'reply', value: boolean): void => {
    const ids = filteredChannels.map((c) => c.id)
    const setter = {
      dash: s.setSelectedDashboard,
      read: s.setSelectedAgentRead,
      write: s.setSelectedAgentWrite,
      reply: s.setSelectedAutoReply
    }[field]
    setter((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => (value ? next.add(id) : next.delete(id)))
      return next
    })
  }

  return { filteredChannels, toggleAllVisible }
}
