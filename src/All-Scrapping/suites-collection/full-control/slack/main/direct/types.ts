// Shapes of the direct Slack Web API client (the engine that syncs messages with a token + cookie).
import type { DashboardSource } from '../../../../../../shared/dashboard-contract'

/** One stored message. Same shape the app's delta store keeps; the suite owns its own copy so it never imports the store. */
export interface SlackStoredMessage {
  ts: string
  user?: string
  text?: string
  /** message subtype (e.g. 'bot_message', 'message_changed') */
  subtype?: string
  /** slack permalink/url if available */
  permalink?: string
  /** Which workspace this message came from. Absent on rows stored before v3. */
  source?: DashboardSource
  /** Thread parent ts when this message is a reply. */
  threadTs?: string
  /** Reply count Slack reported on the thread parent. */
  replyCount?: number
}

export interface DirectApiChannelOptions {
  channelId: string
  /** Epoch seconds floor. 0 = default page limit. */
  sinceTs?: number
  /** Maximum number of messages to fetch in one sync run. Default 1000. */
  maxMessages?: number
  signal?: AbortSignal
}

export interface DirectApiFetchResult {
  messages: SlackStoredMessage[]
  oldestTs: number | null
  newestTs: number | null
  hasMore: boolean
}

export interface DiscoveredSlackChannel {
  id: string
  name: string
  isPrivate: boolean
  isDm: boolean
  kind: 'public' | 'private' | 'dm'
  memberCount?: number
}

/** One authenticated Slack Web API call. */
export type SlackApiCall = (method: string, params: Record<string, string>, signal?: AbortSignal) => Promise<any>
