// Picks the display name for one raw Slack message (profile name, bot name, cached name, id, then Anonymous).
import { slackUserCache } from './user-cache'

/** The fields of a raw Slack message that name its author. */
export interface RawSlackAuthor {
  user?: string
  username?: string
  user_profile?: { display_name?: string; real_name?: string }
}

export function rawMessageUser(raw: RawSlackAuthor): string {
  const rawUser = raw.user
  const cachedName = rawUser ? slackUserCache.get(rawUser) : undefined
  const user =
    raw.user_profile?.display_name ||
    raw.user_profile?.real_name ||
    raw.username ||
    cachedName ||
    rawUser ||
    'Anonymous'
  return String(user).trim() || 'Anonymous'
}
