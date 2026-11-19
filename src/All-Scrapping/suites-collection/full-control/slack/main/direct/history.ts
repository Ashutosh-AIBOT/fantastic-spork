// Fetches channel history through conversations.history, newest first by page, returned oldest first.
import { log } from '../../../../../../main/logging'
import { rawMessageUser } from './message-user'
import type { DirectApiChannelOptions, DirectApiFetchResult, SlackApiCall, SlackStoredMessage } from './types'

/**
 * Fetches messages from a Slack channel using direct conversations.history API.
 * Paginates backwards/incrementally to cover the sinceTs window.
 */
export async function fetchChannelMessages(
  call: SlackApiCall,
  options: DirectApiChannelOptions
): Promise<DirectApiFetchResult> {
  const { channelId, sinceTs = 0, maxMessages = 3000, signal } = options
  const collected: SlackStoredMessage[] = []
  let cursor: string | undefined = undefined
  let hasMore = false

  // Slack returns messages in reverse-chronological order (newest first).
  // oldest parameter restricts messages to those after sinceTs.
  const oldestParam = sinceTs > 0 ? String(sinceTs) : undefined

  let pageCount = 0
  const maxPages = Math.ceil(maxMessages / 200)

  while (pageCount < maxPages && !signal?.aborted) {
    pageCount++
    const params: Record<string, string> = {
      channel: channelId,
      limit: '200'
    }
    if (oldestParam) params.oldest = oldestParam
    if (cursor) params.cursor = cursor

    let body: any
    try {
      body = await call('conversations.history', params, signal)
    } catch (err: any) {
      log.info(`[slack-api-client] error fetching history for ${channelId}:`, {
        error: err.message,
        slackError: err.slackError
      })
      throw err
    }

    const rawList = Array.isArray(body.messages) ? body.messages : []
    if (rawList.length === 0) {
      break
    }

    for (const raw of rawList) {
      if (!raw.ts) continue
      const msg: SlackStoredMessage = {
        ts: String(raw.ts),
        user: rawMessageUser(raw),
        text: String(raw.text || '').trim(),
        source: 'client'
      }

      if (raw.thread_ts) msg.threadTs = String(raw.thread_ts)
      if (typeof raw.reply_count === 'number' && raw.reply_count > 0) {
        msg.replyCount = raw.reply_count
      }

      collected.push(msg)
      if (collected.length >= maxMessages) break
    }

    hasMore = Boolean(body.has_more)
    cursor = body.response_metadata?.next_cursor
    if (!hasMore || !cursor || collected.length >= maxMessages) {
      break
    }
  }

  // Sort chronologically ascending (oldest first)
  collected.sort((a, b) => Number(a.ts) - Number(b.ts))

  const oldestTs = collected.length > 0 ? Number(collected[0].ts) : null
  const newestTs = collected.length > 0 ? Number(collected[collected.length - 1].ts) : null

  return {
    messages: collected,
    oldestTs,
    newestTs,
    hasMore
  }
}
