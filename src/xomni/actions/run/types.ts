import type { DashboardProject } from '../../../shared/dashboard-contract'

import type { AgentAction } from '../action-types'
import type { ChatPort, LogPort, StorePort, SyncPort, TracePort } from '../ports'
export type { AgentAction }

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

/** The app's logger and tracer, handed in by the shell. */
export interface ActionRuntime { log: LogPort; trace: TracePort }

export interface AgentActionContext extends ActionRuntime {
  projectId: string
  project: DashboardProject
  chatService?: ChatPort
  syncEngine?: SyncPort
  monitorStore?: StorePort
  llmGenerate?: (prompt: string, systemPrompt?: string) => Promise<string>
}

/** One action: takes what the user asked for and the card's services, returns the reply. */
export type ActionRunner = (action: AgentAction, ctx: AgentActionContext) => Promise<AgentActionResult>
