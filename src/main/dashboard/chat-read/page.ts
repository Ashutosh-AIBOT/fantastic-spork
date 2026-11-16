import type { DashboardStoredMessage } from '../delta-store'
import { compareTs } from '../delta-store'
import type { ChatRow } from '../chat-types'

export const DEFAULT_LIMIT = 50
export const MAX_LIMIT = 200

/** Rows must be sorted ascending by ts. Returns the newest `limit` older-than-`beforeTs` slice. */
export function selectChatPage(
  rows: ChatRow[],
  beforeTs: string | undefined,
  limit: number
): { page: ChatRow[]; hasMore: boolean; nextBeforeTs: string | null } {
  const filtered = beforeTs ? rows.filter((row) => compareTs(row.msg.ts, beforeTs) < 0) : rows
  const page = filtered.slice(-limit)
  const hasMore = filtered.length > page.length
  return { page, hasMore, nextBeforeTs: hasMore && page.length > 0 ? page[0].msg.ts : null }
}

/** Empty text and Slack housekeeping events are never shown. */
export function isDisplayable(msg: DashboardStoredMessage): boolean {
  if (!msg.text || !msg.text.trim()) return false
  return !(
    msg.subtype === 'message_changed' ||
    msg.subtype === 'message_deleted' ||
    msg.subtype === 'channel_join' ||
    msg.subtype === 'channel_leave'
  )
}

export function clampLimit(requested: number | undefined): number {
  return Math.min(MAX_LIMIT, Math.max(1, Math.floor(requested ?? DEFAULT_LIMIT)))
}
