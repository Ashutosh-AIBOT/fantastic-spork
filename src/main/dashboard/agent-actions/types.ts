import type { DashboardProject } from '../../../shared/dashboard-contract'
import type { DashboardChatService } from '../chat-service'
import type { DashboardSyncEngine } from '../sync-engine'
import type { DashboardScheduleStore } from '../schedule-store'
import type { MonitorStore } from '../monitor-store'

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

export interface AgentActionResult {
  handled: boolean
  action?: AgentAction
  ok: boolean
  cardType?:
    | 'slack_dispatch'
    | 'channel_read'
    | 'scrape_trigger'
    | 'schedule_set'
    | 'permission_denied'
    | 'capabilities'
    | 'help_cheatsheet'
  cardData?: Record<string, unknown>
  replyMarkdown: string
}

export interface AgentActionContext {
  projectId: string
  project: DashboardProject
  chatService?: DashboardChatService
  syncEngine?: DashboardSyncEngine
  scheduleStore?: DashboardScheduleStore
  monitorStore?: Pick<MonitorStore, 'listProjects'> & Partial<Pick<MonitorStore, 'upsertProject'>>
  llmGenerate?: (prompt: string, systemPrompt?: string) => Promise<string>
}

/** One action: takes what the user asked for and the card's services, returns the reply. */
export type ActionRunner = (action: AgentAction, ctx: AgentActionContext) => Promise<AgentActionResult>
