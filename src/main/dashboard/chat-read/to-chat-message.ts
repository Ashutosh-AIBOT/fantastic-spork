import type { DashboardChatMessage, DashboardProject, DashboardSource } from '../../../shared/dashboard-contract'
import type { ChatWorkspaceContext } from '../chat-types'
import type { DashboardStoredMessage } from '../delta-store'
import { slackUserCache } from '../../../suites-collection/full-control/slack'

export function isoFromTs(ts: string): string {
  const seconds = Number(ts)
  return Number.isFinite(seconds) ? new Date(seconds * 1000).toISOString() : new Date().toISOString()
}

const AUTO_REPLY_PHRASES = [
  'Thanks for reaching out', 'Thanks for mentioning me', 'I received your message', 'reviewing this and will get back to you'
]

/** Turn a stored message into what the chat panel shows: who sent it, whether it is ours, a readable name. */
export function toChatMessage(
  project: DashboardProject,
  row: { channelId: string; channelName: string },
  msg: DashboardStoredMessage,
  context: ChatWorkspaceContext | null,
  source: DashboardSource
): DashboardChatMessage {
  const rawUser = msg.user ?? ''
  const isSlackId = /^U[A-Z0-9_]+$/.test(rawUser)
  const selfUserId = project.selfUserId ?? context?.selfUserId ?? null
  const text = msg.text ?? ''
  const hasAutoReplyText = Boolean(text && AUTO_REPLY_PHRASES.some((p) => text.includes(p)))
  const isExplicitMine = rawUser === 'You' || rawUser === 'me' || rawUser === 'bot' || hasAutoReplyText
  const isMine = Boolean(isExplicitMine || (selfUserId && rawUser === selfUserId))
  const resolved =
    context?.names.get(rawUser) ||
    slackUserCache.get(rawUser) ||
    (!isSlackId && rawUser && rawUser !== 'me' ? rawUser : undefined)
  const fallbackName = project.name?.includes('Ashutosh') ? 'Ashutosh' : (rawUser && rawUser !== 'me' ? rawUser : 'Contact') // R44
  const userName = isMine ? (hasAutoReplyText ? 'Cosmic AI' : 'Me') : (resolved || fallbackName)
  return {
    ts: msg.ts, channelId: row.channelId, channelName: row.channelName,
    userId: isMine ? (selfUserId || 'me') : rawUser, userName, source, text, atIso: isoFromTs(msg.ts), isMine
  }
}
