// Shapes of the Slack Web API answers the poller reads.
import type { SlackStoredMessage } from '../direct/types'

export interface PollFetchResult {
  messages: SlackStoredMessage[]
  hasMore: boolean
}

export interface HistoryResponse {
  ok: boolean
  error?: string
  messages?: Array<{
    ts: string
    user?: string
    text?: string
    subtype?: string
    thread_ts?: string
    reply_count?: number
  }>
  response_metadata?: { next_cursor?: string }
}

export interface RepliesResponse {
  ok: boolean
  error?: string
  messages?: Array<{
    ts: string
    user?: string
    text?: string
    subtype?: string
    thread_ts?: string
    reply_count?: number
  }>
  response_metadata?: { next_cursor?: string }
}

export interface AuthTestResponse {
  ok: boolean
  error?: string
  team_id?: string
  team?: string
  user_id?: string
  user?: string
  url?: string
  scopes?: string[]
}

export interface UsersListResponse {
  ok: boolean
  error?: string
  members?: Array<{
    id: string
    name?: string
    real_name?: string
    profile?: { display_name?: string; real_name?: string }
  }>
}

export interface PostMessageResponse {
  ok: boolean
  error?: string
  ts?: string
  channel?: string
}
