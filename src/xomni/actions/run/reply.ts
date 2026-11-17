import type { AgentAction, AgentActionResult } from './types'

/** Formats the final markdown reply with embedded JSON action card comment. */
export function wrapCardReply(result: AgentActionResult): AgentActionResult {
  if (!result.cardType) return result
  const cardMarker = `\n\n<!-- ACTION_CARD: ${JSON.stringify({ type: result.cardType, ok: result.ok, data: result.cardData })} -->`
  return { ...result, replyMarkdown: `${result.replyMarkdown}${cardMarker}` }
}

/** A handled-but-failed reply with plain text only. */
export function refuse(action: AgentAction, replyMarkdown: string): AgentActionResult {
  return wrapCardReply({ handled: true, action, ok: false, replyMarkdown })
}

export const clockTime = (): string => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
