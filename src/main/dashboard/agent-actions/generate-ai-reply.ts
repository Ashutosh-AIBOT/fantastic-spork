import type { DashboardChatMessage } from '../../../shared/dashboard-contract'
import { log } from '../../logging'
import { normalizePlatformName, resolveProjectChannel } from '../agent-channel-resolver'
import { synthesizeReply } from './ai-reply-text'
import { powerRefusalFor } from './power'
import { clockTime, refuse, wrapCardReply } from './reply'
import type { ActionRunner } from './types'

const permissionText = (name: string): string => `⚠️ **Agent Write Permission Required**: Channel or contact **#${name}** is not authorized for posting.`

/** Draft an AI answer for a channel the agent may write to, post it, and say where it went. */
export const generateAiReply: ActionRunner = async (action, ctx) => {
  const { projectId, project, chatService } = ctx
  const targetQuery = action.channelNameOrId
  if (!targetQuery) return refuse(action, 'Please specify a target channel or contact for the AI response (e.g. `/ai-ans #Ashutosh [friendly] : message`).')
  const resolved = resolveProjectChannel(project, targetQuery)
  if (!resolved) return refuse(action, `Could not find channel or contact matching "${targetQuery}".`)
  const { channel } = resolved
  const noPower = powerRefusalFor(project, resolved.source?.platform ?? 'slack')
  if (noPower) return refuse(action, noPower)
  if (!channel.agentWrite) {
    return wrapCardReply({ handled: true, action, ok: false, cardType: 'permission_denied', cardData: { channelId: channel.id, channelName: channel.name }, replyMarkdown: permissionText(channel.name) })
  }
  let history: DashboardChatMessage[] = []
  if (chatService) {
    try { history = (await chatService.loadMessages({ projectId, channelId: channel.id, limit: 15 })).messages || [] } catch { history = [] }
  }
  const persona = action.persona || channel.autoReplyPersona || 'professional'
  const instruction = action.text || 'Please provide an appropriate response to the latest conversation.'
  const text = await synthesizeReply(ctx, persona, channel.name, instruction, history)
  log.project(projectId, 'info', 'ai', `Synthesized AI response with [${persona}] persona for #${channel.name}`, { persona, length: text.length }, project.name)
  if (!chatService) return refuse(action, 'Chat service is unavailable to dispatch AI response.')

  const res = await chatService.sendMessage({ projectId, channelId: channel.id, text, isAgent: true })
  const platform = resolved.source?.platform || normalizePlatformName(action.platform) || 'slack'
  if (!res.ok) {
    const denied = res.code === 'permission_denied'
    return wrapCardReply({
      handled: true, action, ok: false, cardType: denied ? 'permission_denied' : 'slack_dispatch',
      cardData: { channelId: channel.id, channelName: channel.name, error: res.error },
      replyMarkdown: denied ? permissionText(channel.name) : `❌ **Failed to Dispatch AI Response to #${channel.name}**: ${res.error || 'Unknown error'}`
    })
  }
  return wrapCardReply({
    handled: true, action, ok: true, cardType: 'slack_dispatch',
    cardData: { channelId: channel.id, channelName: channel.name, persona, platform, text, ts: res.message?.ts },
    replyMarkdown: [
      `⚡ **AI Response Dispatched with [${persona.toUpperCase()}] Persona to ${platform.toUpperCase()}**`,
      `> Destination: **#${channel.name}**`,
      `> Grounded Context: Injected ${history.length} recent messages (RAG)`,
      `Delivered via ${platform === 'slack' ? 'Direct API' : 'Direct Web Session'} at ${clockTime()}.\n\n*Response Dispatched:*\n${text}`
    ].join('\n')
  })
}
