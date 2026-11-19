// AgentSlackTool: what the agent can do on Slack (read a channel, post, scrape now, schedule scrapes).
import { log } from '../../../../../../main/logging'
import { ScrapeSchedule } from './schedule'
import type {
  AgentSlackReadResult,
  AgentSlackSchedulePayload,
  AgentSlackToolDeps,
  AgentSlackWriteResult
} from './types'

export class AgentSlackTool {
  private readonly schedule = new ScrapeSchedule()

  constructor(private readonly deps: AgentSlackToolDeps) {}

  /** Reads messages from a project's connected channel (public, private, or DM). */
  async readChannelMessages(projectId: string, channelId: string, limit = 50): Promise<AgentSlackReadResult> {
    try {
      const page = await this.deps.chatService.loadMessages({ projectId, channelId, source: 'client', limit })

      return {
        ok: true,
        channelId,
        channelName: page.messages[0]?.channelName,
        messages: page.messages.map((m) => ({
          ts: m.ts,
          user: m.userName || m.userId,
          text: m.text,
          isMine: m.isMine
        }))
      }
    } catch (err) {
      log.error('AgentSlackTool.readChannelMessages failed', { projectId, channelId, err })
      return { ok: false, messages: [], error: err instanceof Error ? err.message : String(err) }
    }
  }

  /** Posts a message to a channel or replies to a thread using the project's authenticated session. */
  async writeChannelMessage(
    projectId: string,
    channelId: string,
    text: string,
    source: 'client' | 'ours' = 'client'
  ): Promise<AgentSlackWriteResult> {
    try {
      const result = await this.deps.chatService.sendMessage({ projectId, channelId, text, source, isAgent: true })

      if (!result.ok) {
        return { ok: false, error: result.error || 'Failed to post message' }
      }

      return { ok: true, ts: result.message?.ts }
    } catch (err) {
      log.error('AgentSlackTool.writeChannelMessage failed', { projectId, channelId, err })
      return { ok: false, error: err instanceof Error ? err.message : String(err) }
    }
  }

  /** Triggers an immediate scrape and sync for the project, returning fresh messages. */
  async triggerScrapeNow(projectId: string): Promise<{ ok: boolean; newMessagesCount?: number; error?: string }> {
    try {
      const snapshot = await this.deps.syncEngine.syncProject(projectId)
      return { ok: true, newMessagesCount: snapshot?.newMessageCount ?? 0 }
    } catch (err) {
      log.error('AgentSlackTool.triggerScrapeNow failed', { projectId, err })
      return { ok: false, error: err instanceof Error ? err.message : String(err) }
    }
  }

  /** Sets up or updates recurring automated scraping / monitoring for a project. */
  setSchedule(payload: AgentSlackSchedulePayload): { ok: boolean } {
    return this.schedule.set(payload, (id) => this.triggerScrapeNow(id))
  }

  destroy(): void {
    this.schedule.clear()
  }
}
