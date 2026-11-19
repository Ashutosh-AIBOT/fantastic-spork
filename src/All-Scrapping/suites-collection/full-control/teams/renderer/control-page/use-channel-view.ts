// Derived lists of the Teams control page: the search filter and the channels and direct chat groups.
import { useMemo } from 'react'
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'

export function useChannelView(channels: ProjectSourceChannel[], channelSearch: string) {
  const filteredChannels = useMemo(() => {
    const q = channelSearch.trim().toLowerCase()
    if (!q) return channels
    return channels.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
  }, [channels, channelSearch])

  const grouped = useMemo(() => {
    const channelsList: ProjectSourceChannel[] = []
    const dms: ProjectSourceChannel[] = []
    for (const channel of filteredChannels) {
      if (channel.isDm || channel.kind === 'dm') dms.push(channel)
      else channelsList.push(channel)
    }
    return { channelsList, dms }
  }, [filteredChannels])

  return { filteredChannels, grouped }
}
