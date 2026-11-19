/** What the Slack agent may do, and the permission each intent needs. Matches `permissions` in suite.json. */
export const SLACK_INTENT_PERMISSION = {
  send_message: 'send-messages',
  read_channel: 'read-messages',
  list_channels: 'list-channels'
} as const

export type SlackIntent = keyof typeof SLACK_INTENT_PERMISSION

export const isSlackIntent = (v: string): v is SlackIntent => v in SLACK_INTENT_PERMISSION

/** A channel the card watches, with what the agent may do there. */
export interface SlackChannelAccess {
  id: string
  name: string
  agentRead: boolean
  agentWrite: boolean
}

const clean = (v: string): string => v.replace(/^[#@]+/, '').toLowerCase()

/** The channel a user typed (id, #name or name, any case). */
export function findAccess(channels: readonly SlackChannelAccess[], ref: string): SlackChannelAccess | undefined {
  const wanted = clean(ref)
  return channels.find((c) => c.id === ref || clean(c.id) === wanted || clean(c.name) === wanted)
}
