import type { DashboardChatMessage } from '../../../shared/dashboard-contract'
import { resolveProjectChannel } from '../agent-channel-resolver'
import { powerRefusalFor } from './power'
import { refuse, wrapCardReply } from './reply'
import type { ActionRunner } from './types'

/** Show the latest few stored messages of one channel (client side first, then ours). */
export const readChannel: ActionRunner = async (action, ctx) => {
  const { projectId, project, chatService } = ctx
  const targetQuery = action.channelNameOrId || ''
  const limit = Math.min(Math.max(1, action.count || 3), 20)
  const resolved = resolveProjectChannel(project, targetQuery)
  if (!resolved) return refuse(action, `Channel **#${targetQuery}** was not found in this project's monitored sources. Check the channel list in Workspace Control.`)
  const { channel } = resolved
  const noPower = powerRefusalFor(project, resolved.source?.platform ?? 'slack')
  if (noPower) return refuse(action, noPower)
  if (!chatService) return refuse(action, 'Chat service is unavailable.')
  try {
    let page = await chatService.loadMessages({ projectId, channelId: channel.id, source: 'client', limit })
    if (!page.messages || page.messages.length === 0) {
      // Try 'ours' source if client source had no messages
      page = await chatService.loadMessages({ projectId, channelId: channel.id, source: 'ours', limit })
    }
    if (!page.messages || page.messages.length === 0) {
      return wrapCardReply({
        handled: true, action, ok: true, cardType: 'channel_read',
        cardData: { channelId: channel.id, channelName: channel.name, count: 0 },
        replyMarkdown: `No stored messages found in **#${channel.name}** yet. You can ask me to **"scrape now"** to pull latest messages directly from Slack!`
      })
    }
    const msgs = page.messages.slice(0, limit)
    const formatted = msgs.map((m: DashboardChatMessage, idx: number) => {
      const user = m.userName || m.userId || 'Unknown'
      const time = m.atIso ? new Date(m.atIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
      return `${idx + 1}. **${user}** (${time}): *${m.text}*`
    }).join('\n')
    return wrapCardReply({
      handled: true, action, ok: true, cardType: 'channel_read',
      cardData: { channelId: channel.id, channelName: channel.name, count: msgs.length, messages: msgs.map((m) => ({ user: m.userName || m.userId, text: m.text, ts: m.ts })) },
      replyMarkdown: [`📖 **Latest ${msgs.length} message(s) in #${channel.name}:**`, '', formatted].join('\n')
    })
  } catch (err) {
    return refuse(action, `Could not read messages from **#${channel.name}**: ${err instanceof Error ? err.message : String(err)}`)
  }
}
