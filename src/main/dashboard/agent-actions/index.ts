import { chatOnlyQuery } from './chat-only-query'
import { generateAiReply } from './generate-ai-reply'
import { gateAction } from './power'
import { listCapabilities } from './list-capabilities'
import { readChannel } from './read-channel'
import { sendSlack } from './send-slack'
import { setSchedule } from './set-schedule'
import { showHelp } from './show-help'
import { triggerScrape } from './trigger-scrape'
import type { ActionRunner, AgentAction, AgentActionContext, AgentActionResult } from './types'

export * from './types'

const RUNNERS: Record<AgentAction['type'], ActionRunner> = {
  send_slack: sendSlack,
  read_channel: readChannel,
  trigger_scrape: triggerScrape,
  set_schedule: setSchedule,
  list_capabilities: listCapabilities,
  show_help: showHelp,
  generate_ai_reply: generateAiReply,
  chat_only_query: chatOnlyQuery
}

/** Executes the resolved agent action against backend dependencies. Unknown actions are left unhandled. */
export async function executeAgentAction(action: AgentAction, ctx: AgentActionContext): Promise<AgentActionResult> {
  const run = RUNNERS[action.type]
  if (!run) return { handled: false, ok: false, replyMarkdown: '' }
  return gateAction(action, ctx.project) ?? run(action, ctx)
}
