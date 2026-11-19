// Derived lists of the WhatsApp control page: the search filter and the direct / group chat groups.
import { useMemo } from 'react'
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'

export function useChannelView(channels: ProjectSourceChannel[], channelSearch: string) {
  const filteredChannels = useMemo(() => {
    const q = channelSearch.trim().toLowerCase()
    if (!q) return channels
    return channels.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
  }, [channels, channelSearch])

  const grouped = useMemo(() => {
    const directChats: ProjectSourceChannel[] = []
    const groupChats: ProjectSourceChannel[] = []
    for (const channel of filteredChannels) {
      if (channel.kind === 'group-dm' || channel.name.toLowerCase().includes('group')) {
        groupChats.push(channel)
      } else {
        directChats.push(channel)
      }
    }
    return { directChats, groupChats }
  }, [filteredChannels])

  return { filteredChannels, grouped }
}
