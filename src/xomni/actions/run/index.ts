import { chatOnlyQuery } from './chat-only-query'
import { generateAiReply } from './generate-ai-reply'
import { gateAction } from './power'
import { traceHub } from '../../trace'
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

/** How an action result is written to the trace: permission and power refusals are "denied", other failures "error". */
function classify(result: AgentActionResult): { outcome: 'ok' | 'denied' | 'error'; reason?: string } {
  if (!result.handled || result.ok) return { outcome: 'ok' }
  const reason = result.replyMarkdown.replace(/<!--[\s\S]*?-->/g, '').replace(/[*_`#>]/g, '').trim().split('\n')[0]
  const refused = result.cardType === 'permission_denied' || /Power not added|no powers yet/.test(result.replyMarkdown)
  return { outcome: refused ? 'denied' : 'error', reason }
}

/** Executes the resolved agent action against backend dependencies. Unknown actions are left unhandled. Every action is traced. */
export async function executeAgentAction(action: AgentAction, ctx: AgentActionContext): Promise<AgentActionResult> {
  const run = RUNNERS[action.type]
  if (!run) return { handled: false, ok: false, replyMarkdown: '' }
  return traceHub.run(
    { event: `agent.${action.type}`, companyId: ctx.project.companyId, cardId: ctx.projectId, controller: 'xomni', meta: { type: action.type }, classify: (r) => classify(r as AgentActionResult) },
    async () => gateAction(action, ctx.project) ?? run(action, ctx)
  )
}
