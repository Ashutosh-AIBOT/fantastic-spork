// Builds the SlackPort the agent uses, from two small services the app passes in (project list, chat service).
import type { SlackChannelAccess } from '../shared/permissions'
import type { SlackPort } from './port'

/** The part of the app's project store the port reads: each card's sources and their channels. */
export interface SlackPortProjects {
  listProjects(): Promise<Array<{
    id: string
    sources?: Array<{
      platform?: string
      enabled?: boolean
      channels?: Array<{ id: string; name: string; agentRead?: boolean; agentWrite?: boolean }>
    }>
  }>>
}

/** The part of the app's chat service the port calls. */
export interface SlackPortChat {
  sendMessage(input: { projectId: string; channelId: string; text: string; isAgent: boolean }): Promise<{
    ok: boolean
    message?: { ts?: string }
    error?: string
    code?: string
  }>
  loadMessages(input: { projectId: string; channelId: string; limit: number }): Promise<{
    messages: Array<{ userName?: string; userId?: string; text: string; ts: string }>
  }>
}

export interface SlackPortDeps {
  monitorStore: SlackPortProjects
  chatService: SlackPortChat
}

/** Connects the Slack suite's agent to the app: the card's Slack channels and the existing chat service. */
export function createSlackPort({ monitorStore, chatService }: SlackPortDeps): SlackPort {
  return {
    async channels(cardId): Promise<SlackChannelAccess[]> {
      const project = (await monitorStore.listProjects()).find((p) => p.id === cardId)
      return (project?.sources ?? [])
        .filter((s) => s.platform === 'slack' && s.enabled !== false)
        .flatMap((s) => s.channels ?? [])
        .map((c) => ({ id: c.id, name: c.name, agentRead: Boolean(c.agentRead), agentWrite: Boolean(c.agentWrite) }))
    },
    async send(cardId, channelId, text) {
      const res = await chatService.sendMessage({ projectId: cardId, channelId, text, isAgent: true })
      return { ok: res.ok, ts: res.message?.ts, error: res.error, code: res.code }
    },
    async read(cardId, channelId, limit) {
      const page = await chatService.loadMessages({ projectId: cardId, channelId, limit })
      return page.messages.map((m) => ({ user: m.userName || m.userId || 'Unknown', text: m.text, ts: m.ts }))
    }
  }
}
