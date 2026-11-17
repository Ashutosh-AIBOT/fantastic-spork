// Picks the badge label and colour (DM / Private / Public) shown next to a channel name.
import type { ProjectSourceChannel } from '../../../../../shared/dashboard-contract'

export function kindBadge(channel: ProjectSourceChannel): { label: string; color: string } {
  if (channel.isDm || channel.kind === 'dm') return { label: 'DM', color: '#a855f7' }
  if (channel.isPrivate || channel.kind === 'private') return { label: 'Private', color: '#f59e0b' }
  return { label: 'Public', color: '#3b82f6' }
}
