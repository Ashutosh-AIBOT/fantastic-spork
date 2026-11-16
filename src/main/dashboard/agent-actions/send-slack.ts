import { log } from '../../logging'
import { resolveProjectChannel } from '../agent-channel-resolver'
import { powerRefusalFor } from './power'
import { refuse } from './reply'
import { sendReply, type SendOutcome } from './send-slack-reply'
import type { ActionRunner } from './types'

/** Send the user's text to each named channel the agent is allowed to write to. */
export const sendSlack: ActionRunner = async (action, ctx) => {
  const { projectId, project, chatService } = ctx
  const targets = action.targetChannels && action.targetChannels.length > 0 ? action.targetChannels : action.channelNameOrId ? [action.channelNameOrId] : []
  const text = (action.text || '').trim()
  if (targets.length === 0 || !text) return refuse(action, 'Please specify the destination contact(s) or channel(s) and the message text to send.')
  if (!chatService) return refuse(action, 'Chat service is unavailable. Could not send message.')

  const out: SendOutcome = { delivered: [], locked: [], failed: [], notFound: [] }
  for (const targetQuery of targets) {
    const resolved = resolveProjectChannel(project, targetQuery)
    if (!resolved) { out.notFound.push(targetQuery); continue }
    const { channel } = resolved
    const noPower = powerRefusalFor(project, resolved.source?.platform ?? 'slack')
    if (noPower) { out.failed.push({ id: channel.id, name: channel.name, error: noPower }); continue }
    // Strict security guardrail: check agentWrite permission
    if (!channel.agentWrite) {
      out.locked.push({ id: channel.id, name: channel.name })
      log.project(projectId, 'warn', 'permission', `Agent write disabled for channel #${channel.name}`, { channelId: channel.id }, project.name)
      continue
    }
    log.project(projectId, 'info', 'permission', `Agent write authorized for channel #${channel.name}`, { channelId: channel.id }, project.name)
    try {
      const res = await chatService.sendMessage({ projectId, channelId: channel.id, text, isAgent: true })
      if (res.ok) {
        out.delivered.push({ id: channel.id, name: channel.name, ts: res.message?.ts })
        log.project(projectId, 'info', 'dispatch', `Delivered message to #${channel.name}`, { channelId: channel.id, ts: res.message?.ts }, project.name)
      } else {
        out.failed.push({ id: channel.id, name: channel.name, error: res.error || 'Message dispatch rejected by platform' })
        log.project(projectId, 'error', 'dispatch', `Message dispatch to #${channel.name} rejected: ${res.error}`, { channelId: channel.id }, project.name)
      }
    } catch (err) {
      log.error(`send_slack dispatch failed for ${channel.name}:`, err)
      out.failed.push({ id: channel.id, name: channel.name, error: err instanceof Error ? err.message : 'Network error occurred during dispatch' })
    }
  }
  return sendReply(action, text, out)
}
