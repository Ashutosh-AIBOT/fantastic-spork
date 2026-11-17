// The shape of one action Xomni can run. Pure type, no app imports.
export interface AgentAction {
  type:
    | 'send_slack'
    | 'read_channel'
    | 'trigger_scrape'
    | 'set_schedule'
    | 'list_capabilities'
    | 'generate_ai_reply'
    | 'show_help'
    | 'chat_only_query'
  channelNameOrId?: string
  targetChannels?: string[]
  platform?: string
  persona?: string
  text?: string
  count?: number
  intervalMinutes?: number
  enabled?: boolean
}
