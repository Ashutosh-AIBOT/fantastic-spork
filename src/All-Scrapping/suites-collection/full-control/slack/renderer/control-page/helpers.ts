// Small shared pieces of the Slack control page: the tab names and the channel kind badge text.
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'

export type ControlTab = 'channels' | 'schedules' | 'logs'

export function kindLabel(channel: ProjectSourceChannel): string {
  if (channel.isDm || channel.kind === 'dm') return 'DM'
  if (channel.isPrivate || channel.kind === 'private') return 'Private'
  return 'Public'
}
