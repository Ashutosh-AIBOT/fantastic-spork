// Two small Web API calls: expand the replies of one thread, and post a message to a channel or DM.
import { log } from '../../../../../../main/logging'
import { rawMessageUser } from './message-user'
import type { SlackApiCall, SlackStoredMessage } from './types'

/** Expands replies for a thread parent. */
export async function fetchThreadReplies(
  call: SlackApiCall,
  channelId: string,
  threadTs: string,
  signal?: AbortSignal
): Promise<SlackStoredMessage[]> {
  try {
    const body = await call('conversations.replies', { channel: channelId, ts: threadTs, limit: '100' }, signal)

    const rawList = Array.isArray(body.messages) ? body.messages : []
    const replies: SlackStoredMessage[] = []

    for (const raw of rawList) {
      if (!raw.ts || raw.ts === threadTs) continue // skip parent
      replies.push({
        ts: String(raw.ts),
        user: rawMessageUser(raw),
        text: String(raw.text || '').trim(),
        source: 'client',
        threadTs
      })
    }

    replies.sort((a, b) => Number(a.ts) - Number(b.ts))
    return replies
  } catch {
    return []
  }
}

/** Posts a message to a Slack channel or DM via direct chat.postMessage API. Runs in ~150ms with Zero-DOM. */
export async function postChannelMessage(
  call: SlackApiCall,
  channelId: string,
  text: string,
  signal?: AbortSignal
): Promise<{ ok: boolean; ts?: string; error?: string }> {
  try {
    const body = await call('chat.postMessage', { channel: channelId, text: text.trim(), as_user: 'true' }, signal)
    return {
      ok: true,
      ts: body.ts ? String(body.ts) : undefined
    }
  } catch (err: any) {
    log.info('[slack-api-client] postChannelMessage error:', { channelId, error: err?.message })
    return {
      ok: false,
      error: err?.slackError || err?.message || 'unknown_error'
    }
  }
}
