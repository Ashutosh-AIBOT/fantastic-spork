import type { A2AAddress } from './types'

const AGENT = /^[a-z][a-z0-9-]{1,31}$/
const CARD = /^[A-Za-z0-9_-]{1,64}$/

export function formatAddress(agent: string, cardId: string): A2AAddress {
  if (!AGENT.test(agent) || !CARD.test(cardId)) throw new Error('Invalid agent or card id.')
  return `${agent}@card:${cardId}`
}

export function parseAddress(address: string): { agent: string; cardId: string } | null {
  const m = /^([a-z][a-z0-9-]{1,31})@card:([A-Za-z0-9_-]{1,64})$/.exec(address ?? '')
  return m ? { agent: m[1], cardId: m[2] } : null
}

/** `@slack tell #ops hi` -> { mention: 'slack', rest: 'tell #ops hi' }. Null when no leading mention. */
export function parseMention(text: string): { mention: string; rest: string } | null {
  const m = /^\s*@([a-z][a-z0-9-]{1,31})\b\s*(.*)$/s.exec(text ?? '')
  return m ? { mention: m[1], rest: m[2].trim() } : null
}
