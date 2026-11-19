// Small shared pieces of the Teams control page: the tab ids and the filter that keeps only Teams chats.
export type ControlTab = 'channels' | 'schedules' | 'logs'

export const isTeams = (c: any): boolean =>
  !String(c.id || '').startsWith('C') &&
  !String(c.id || '').startsWith('U') &&
  !String(c.name || '').startsWith('#') &&
  c.messageCount !== 0 &&
  c.hasMessages !== false
