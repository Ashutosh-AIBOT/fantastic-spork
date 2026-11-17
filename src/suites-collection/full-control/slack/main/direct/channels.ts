// Discovers every public, private and direct-message channel of the workspace through the Web API.
import type { DiscoveredSlackChannel, SlackApiCall } from './types'
import { slackUserCache } from './user-cache'

/** Discovers all public, private, and direct-message channels in the workspace via Direct API in ~200ms without touching the DOM. */
export async function listWorkspaceChannels(
  call: SlackApiCall,
  loadUsers: (signal?: AbortSignal) => Promise<Map<string, string>>,
  signal?: AbortSignal
): Promise<DiscoveredSlackChannel[]> {
  if (slackUserCache.size === 0) {
    await loadUsers(signal).catch(() => {})
  }

  const channels: DiscoveredSlackChannel[] = []
  let cursor: string | undefined = undefined
  let pageCount = 0

  while (pageCount < 5 && !signal?.aborted) {
    pageCount++
    const params: Record<string, string> = {
      types: 'public_channel,private_channel,mpim,im',
      exclude_archived: 'true',
      limit: '500'
    }
    if (cursor) params.cursor = cursor

    let body: any
    try {
      body = await call('conversations.list', params, signal)
    } catch (err: any) {
      try {
        body = await call('users.conversations', params, signal)
      } catch {
        throw err
      }
    }

    for (const c of body.channels ?? []) {
      const isDm = Boolean(c.is_im || c.is_mpim)
      const isPrivate = Boolean(c.is_private)
      let name = c.name
      if (isDm) {
        const dmUserId = c.user
        const dmUserName = dmUserId ? (slackUserCache.get(dmUserId) || dmUserId) : c.id
        name = `@${dmUserName}`
      } else if (!name) {
        name = c.id
      }

      channels.push({
        id: c.id,
        name,
        isPrivate,
        isDm,
        kind: isDm ? 'dm' : isPrivate ? 'private' : 'public',
        memberCount: c.num_members
      })
    }

    cursor = body.response_metadata?.next_cursor
    if (!cursor) break
  }

  // Sort: public & private channels alphabetically, then DMs
  channels.sort((a, b) => {
    if (a.isDm !== b.isDm) return a.isDm ? 1 : -1
    return a.name.localeCompare(b.name)
  })

  return channels
}
