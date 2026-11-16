import type { DashboardSendMessagePayload, DashboardSendMessageResult } from '../../../shared/dashboard-contract'
import { findChannel, findSourceWithChannel } from './channel-match'
import { TEAMS, WHATSAPP, sendViaBrowser } from './browser-send'
import type { ChatSendEnv } from './env'
import { sendViaSlack } from './slack-send'

export const MAX_TEXT_LENGTH = 4000
const PLATFORM_NAME = { whatsapp: 'WhatsApp', teams: 'Teams' } as const

/** Validate a chat message and send it through the platform that owns the target channel. */
export async function sendChatMessage(
  env: ChatSendEnv,
  payload: DashboardSendMessagePayload
): Promise<DashboardSendMessageResult> {
  const text = (payload.text ?? '').trim()
  if (!text) return { ok: false, code: 'invalid_text', error: 'Write a message before sending.' }
  const project = await env.projectFor(payload.projectId)
  if (!project) return { ok: false, code: 'not_connected', error: 'This project no longer exists.' }

  // A channel of a WhatsApp or Teams source goes through that platform's web page.
  const targetSource = findSourceWithChannel(project.sources, payload.channelId)
  const platform = targetSource?.platform
  if (text.length > MAX_TEXT_LENGTH) {
    const name = platform === 'whatsapp' || platform === 'teams' ? PLATFORM_NAME[platform] : 'Slack'
    return { ok: false, code: 'invalid_text', error: `${name} messages are limited to ${MAX_TEXT_LENGTH} characters.` }
  }
  if (targetSource && (platform === 'whatsapp' || platform === 'teams')) {
    return sendViaBrowser({
      env, platform: platform === 'whatsapp' ? WHATSAPP : TEAMS, project, source: targetSource,
      channel: findChannel(targetSource, payload.channelId), payload, text
    })
  }
  return sendViaSlack(env, project, payload, text)
}
