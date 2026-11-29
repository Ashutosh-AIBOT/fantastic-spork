import type { ChatMsg } from './ChatMessageThread'

/** The earlier messages of this conversation, so the one-shot agents (OpenClaw, Hermes, Claude Code, AGY) answer with the chat in mind. */
export const chatHistory = (msgs: readonly ChatMsg[]): string | undefined => {
  const clip = (t: string): string => (t.length > 1200 ? `${t.slice(0, 1200)}…` : t)
  const lines = msgs.slice(-8).map((m) => `${m.mine ? 'User' : 'Assistant'}: ${clip(m.text)}`)
  return lines.length ? `Earlier in this chat:\n${lines.join('\n')}` : undefined
}
