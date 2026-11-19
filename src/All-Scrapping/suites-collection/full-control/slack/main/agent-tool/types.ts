// Shapes of the Slack agent tool: its results, and the small app services it is given.

export interface AgentSlackReadResult {
  ok: boolean
  channelId?: string
  channelName?: string
  messages: Array<{
    ts: string
    user: string
    text: string
    isMine?: boolean
  }>
  error?: string
}

export interface AgentSlackWriteResult {
  ok: boolean
  ts?: string
  error?: string
}

export interface AgentSlackSchedulePayload {
  projectId: string
  intervalMinutes: number
  enabled: boolean
}

/** The part of the app's chat service the tool calls. */
export interface AgentSlackChat {
  loadMessages(input: { projectId: string; channelId: string; source: 'client' | 'ours'; limit: number }): Promise<{
    messages: Array<{ ts: string; userName?: string; userId: string; text: string; isMine?: boolean; channelName?: string }>
  }>
  sendMessage(input: {
    projectId: string
    channelId: string
    text: string
    source: 'client' | 'ours'
    isAgent: boolean
  }): Promise<{ ok: boolean; error?: string; message?: { ts?: string } }>
}

/** The part of the app's sync engine the tool calls. */
export interface AgentSlackSync {
  syncProject(projectId: string): Promise<{ newMessageCount?: number } | null | undefined>
}

/** What the app hands to the tool. The stores are accepted for compatibility; the tool does not use them. */
export interface AgentSlackToolDeps {
  chatService: AgentSlackChat
  syncEngine: AgentSlackSync
  historyStore: unknown
  deltaStore: unknown
  profileStore: unknown
}
