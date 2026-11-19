// Derived lists of the Slack control page: the search filter and the public / private / DM groups.
import { useMemo } from 'react'
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'

export function useChannelView(channels: ProjectSourceChannel[], channelSearch: string) {
  const filteredChannels = useMemo(() => {
    const q = channelSearch.trim().toLowerCase()
    if (!q) return channels
    return channels.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
  }, [channels, channelSearch])

  const grouped = useMemo(() => {
    const publicChannels: ProjectSourceChannel[] = []
    const privateChannels: ProjectSourceChannel[] = []
    const dms: ProjectSourceChannel[] = []
    for (const channel of filteredChannels) {
      if (channel.isDm || channel.kind === 'dm') dms.push(channel)
      else if (channel.isPrivate || channel.kind === 'private') privateChannels.push(channel)
      else publicChannels.push(channel)
    }
    return { publicChannels, privateChannels, dms }
  }, [filteredChannels])

  return { filteredChannels, grouped }
}
