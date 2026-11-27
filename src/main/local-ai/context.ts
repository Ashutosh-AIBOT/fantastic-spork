import type { NimChatMessage } from '../dashboard/ai-provider'

/** Rough tokens of a text (≈ 4 characters a token for English; safe side for a 4k model). */
export const approxTokens = (text: string): number => Math.ceil(text.length / 3.5)

/**
 * Fits a conversation into the small local context (plan v4 §T): keeps every system message and the last user
 * message, drops the oldest turns first, and shortens the longest remaining text (usually the evidence pack) so
 * input + reply fit `contextTokens`.
 */
export function fitContext(messages: NimChatMessage[], contextTokens: number, replyTokens: number): NimChatMessage[] {
  const budget = Math.max(256, contextTokens - replyTokens - 64)
  const total = (m: NimChatMessage[]): number => m.reduce((n, x) => n + approxTokens(x.content) + 4, 0)
  let out = messages.map((m) => ({ ...m }))
  const lastUser = out.map((m) => m.role).lastIndexOf('user')
  // 1. drop the oldest non-system turns (never the last user message)
  while (total(out) > budget) {
    const i = out.findIndex((m, idx) => m.role !== 'system' && idx !== out.map((x) => x.role).lastIndexOf('user'))
    if (i < 0 || (lastUser >= 0 && out.filter((m) => m.role !== 'system').length <= 1)) break
    out = out.filter((_, idx) => idx !== i)
  }
  // 2. shorten the longest texts until it fits
  for (let guard = 0; total(out) > budget && guard < 50; guard += 1) {
    const longest = out.reduce((a, m, i) => (m.content.length > out[a]!.content.length ? i : a), 0)
    const m = out[longest]!
    const over = (total(out) - budget) * 3.5
    const keep = Math.max(200, Math.floor(m.content.length - over - 40))
    if (keep >= m.content.length) break
    out[longest] = { ...m, content: `${m.content.slice(0, keep)}\n…[shortened to fit the local model]` }
  }
  return out
}
