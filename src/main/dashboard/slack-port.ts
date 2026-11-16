import type { SlackChannelAccess, SlackPort } from '../../suites-collection/full-control/slack'
import type { DashboardChatService } from './chat-service'
import type { MonitorStore } from './monitor-store'

export interface SlackPortDeps {
  monitorStore: Pick<MonitorStore, 'listProjects'>
  chatService: Pick<DashboardChatService, 'sendMessage' | 'loadMessages'>
}

/** Connects the Slack suite's agent to this app: the card's Slack channels and the existing chat service. */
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
