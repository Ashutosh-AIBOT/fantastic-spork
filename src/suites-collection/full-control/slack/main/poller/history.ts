// Poller reads: channel history with newest threads expanded, and the replies of one thread.
import type { SlackStoredMessage } from '../direct/types'
import { callApi } from './call-api'
import { slackPermalink } from './helpers'
import type { HistoryResponse, PollFetchResult, RepliesResponse } from './types'

/** Pages of channel history per sync (200 messages each at Slack's max). */
const MAX_HISTORY_PAGES = 5
/** Threads expanded per channel per sync, and pages inside each thread. */
const MAX_THREADS_PER_SYNC = 10
const MAX_THREAD_PAGES = 3

export async function fetchReplies(
  token: string,
  channelId: string,
  parentTs: string,
  teamUrl: string | null
): Promise<SlackStoredMessage[]> {
  const out: SlackStoredMessage[] = []
  let cursor: string | undefined
  let pages = 0
  do {
    const res = await callApi<RepliesResponse>('conversations.replies', token, {
      channel: channelId,
      ts: parentTs,
      limit: '200',
      ...(cursor ? { cursor } : {})
    })
    for (const m of res.messages ?? []) {
      if (m.ts === parentTs) continue
      out.push({
        ts: m.ts,
        user: m.user,
        text: m.text ?? '',
        subtype: m.subtype,
        permalink: slackPermalink(teamUrl, channelId, m.ts),
        threadTs: m.thread_ts ?? parentTs
      })
    }
    cursor = res.response_metadata?.next_cursor || undefined
    pages += 1
  } while (cursor && pages < MAX_THREAD_PAGES)
  return out
}

export async function fetchHistoryPages(
  input: { token: string; channelId: string; afterTs?: string; limit?: number },
  teamUrl: string | null
): Promise<PollFetchResult> {
  const messages: SlackStoredMessage[] = []
  const seen = new Set<string>()
  let cursor: string | undefined
  let pages = 0
  let more = false

  do {
    const res = await callApi<HistoryResponse>('conversations.history', input.token, {
      channel: input.channelId,
      limit: String(input.limit ?? 200),
      ...(input.afterTs ? { oldest: input.afterTs } : {}),
      ...(cursor ? { cursor } : {})
    })
    for (const m of res.messages ?? []) {
      if (seen.has(m.ts)) continue
      seen.add(m.ts)
      messages.push({
        ts: m.ts,
        user: m.user,
        text: m.text ?? '',
        subtype: m.subtype,
        permalink: slackPermalink(teamUrl, input.channelId, m.ts),
        ...(m.thread_ts && m.thread_ts !== m.ts ? { threadTs: m.thread_ts } : {}),
        ...(typeof m.reply_count === 'number' ? { replyCount: m.reply_count } : {})
      })
    }
    cursor = res.response_metadata?.next_cursor || undefined
    pages += 1
    more = Boolean(cursor)
  } while (cursor && pages < MAX_HISTORY_PAGES)

  // Threads are expanded for the parents we just fetched: the agent must see
  // the answer that lives three replies below the message it matched.
  const parents = messages
    .filter((m) => (m.replyCount ?? 0) > 0 && !m.threadTs)
    .slice(0, MAX_THREADS_PER_SYNC)
  for (const parent of parents) {
    try {
      const replies = await fetchReplies(input.token, input.channelId, parent.ts, teamUrl)
      for (const reply of replies) {
        if (seen.has(reply.ts)) continue
        seen.add(reply.ts)
        messages.push(reply)
      }
    } catch {
      // A thread that cannot be read must not lose the parent message.
    }
  }

  return { messages, hasMore: more }
}
