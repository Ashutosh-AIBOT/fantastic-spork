import type { DashboardChatMessage } from '../../../shared/dashboard-contract'
import { resolveProjectChannel } from '../agent-channel-resolver'
import type { ActionRunner } from './types'

/** A private question answered only in the chat window. Nothing is ever posted to a channel. */
export const chatOnlyQuery: ActionRunner = async (action, ctx) => {
  const { projectId, project, chatService } = ctx
  const targetQuery = action.channelNameOrId
  let history: DashboardChatMessage[] = []
  let channelName = targetQuery || 'Project'
  if (targetQuery && chatService) {
    const resolved = resolveProjectChannel(project, targetQuery)
    if (resolved) {
      channelName = resolved.channel.name
      try { history = (await chatService.loadMessages({ projectId, channelId: resolved.channel.id, limit: 15 })).messages || [] } catch { history = [] }
    }
  }
  const queryText = action.text || 'Please summarize the latest updates.'
  let reply: string
  if (ctx.llmGenerate) {
    try {
      const system = [
        `You are Cosmic AI Copilot assisting with #${channelName}.`,
        `IMPORTANT: This is a private UI query. Do NOT send or dispatch anything to any channel. Answer the user's question directly and concisely based on recent channel history.`,
        history.length > 0 ? `Recent Channel Messages:\n${history.slice(-10).map((m) => `${m.userName || m.userId}: ${m.text}`).join('\n')}` : 'No recent messages in history.'
      ].join('\n\n')
      reply = await ctx.llmGenerate(queryText, system)
    } catch (err) {
      reply = `Could not generate AI response: ${err instanceof Error ? err.message : String(err)}`
    }
  } else {
    reply = `[Private Chat Query for #${channelName}]: ${queryText}`
  }
  return { handled: true, action, ok: true, replyMarkdown: reply }
}
