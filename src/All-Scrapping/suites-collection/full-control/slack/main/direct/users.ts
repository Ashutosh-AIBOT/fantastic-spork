// Slack user lookups: load the whole workspace user list, or resolve one id, into the shared name cache.
import { log } from '../../../../../../main/logging'
import type { SlackApiCall } from './types'
import { saveSlackUserStore, slackUserCache } from './user-cache'

/** Loads all workspace users to map user IDs (U0C781CFVLK) to real display names. */
export async function loadWorkspaceUsers(call: SlackApiCall, signal?: AbortSignal): Promise<Map<string, string>> {
  try {
    let cursor: string | undefined = undefined
    let pages = 0
    while (pages < 5 && !signal?.aborted) {
      pages++
      const params: Record<string, string> = { limit: '500' }
      if (cursor) params.cursor = cursor
      const body = await call('users.list', params, signal)
      if (Array.isArray(body.members)) {
        for (const m of body.members) {
          if (!m.id) continue
          const displayName =
            m.profile?.display_name ||
            m.profile?.real_name ||
            m.real_name ||
            m.name
          if (displayName) {
            slackUserCache.set(m.id, displayName)
          }
        }
      }
      cursor = body.response_metadata?.next_cursor
      if (!cursor) break
    }
    saveSlackUserStore()
  } catch (err) {
    log.info('[slack-api-client] error loading users.list:', { error: (err as { message?: string } | undefined)?.message })
  }
  return slackUserCache
}

/** Resolves a single user ID to a friendly display name. */
export async function resolveUserName(call: SlackApiCall, userId: string, signal?: AbortSignal): Promise<string> {
  if (!userId) return 'Anonymous'
  if (slackUserCache.has(userId)) {
    return slackUserCache.get(userId)!
  }
  try {
    const body = await call('users.info', { user: userId }, signal)
    if (body.user) {
      const u = body.user
      const displayName =
        u.profile?.display_name ||
        u.profile?.real_name ||
        u.real_name ||
        u.name
      if (displayName) {
        slackUserCache.set(userId, displayName)
        saveSlackUserStore()
        return displayName
      }
    }
  } catch {
    // ignore
  }
  return userId
}
