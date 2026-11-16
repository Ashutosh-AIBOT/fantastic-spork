import { formatAddress, parseMention, type A2AAddress } from '../../shared/a2a'
import type { ChildAgents } from './registry'

export interface RoutedMention {
  address: A2AAddress
  /** The message with the `@name` removed. */
  rest: string
}

/** "@slack tell #ops hi" in card X becomes the address of that card's Slack agent, if one is registered. */
export function routeMention(text: string, cardId: string, agents: ChildAgents): RoutedMention | null {
  const m = parseMention(text)
  if (!m) return null
  let address: A2AAddress
  try { address = formatAddress(m.mention, cardId) } catch { return null }
  return agents.get(address) ? { address, rest: m.rest } : null
}

/** What `@` offers in the composer: the mentions this card can actually reach, sorted. */
export function mentionChoices(cardId: string, agents: ChildAgents): string[] {
  return agents.addresses().filter((a) => a.endsWith(`@card:${cardId}`)).map((a) => a.split('@')[0]).sort()
}
