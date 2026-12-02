import { CARD_TYPES, type CardTypeOption } from './card-types'

export interface CardTypeMatch {
  card: CardTypeOption
  score: number
}

const STOP = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'card', 'make', 'create', 'want', 'need', 'work', 'help', 'user', 'my'])
const wordsOf = (s: string): string[] =>
  s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w))

/** Checks all 32 user work card types against a natural-language requirement so agents know which card fits or when to propose a new one. */
export function matchCardTypes(requirement: string): {
  allTypes: readonly CardTypeOption[]
  matches: CardTypeMatch[]
  bestReady: CardTypeOption | null
  bestComingSoon: CardTypeOption | null
} {
  const userTypes = CARD_TYPES.filter((t) => !t.system)
  const qWords = new Set(wordsOf(requirement))
  const scored: CardTypeMatch[] = []
  for (const c of userTypes) {
    const hay = wordsOf(`${c.id.replace(/_/g, ' ')} ${c.label} ${c.description}`)
    let score = 0
    for (const w of qWords) {
      if (c.id.includes(w) || c.label.toLowerCase().includes(w)) score += 3
      else if (hay.some((h) => h.includes(w) || w.includes(h))) score += 1
    }
    if (score > 0) scored.push({ card: c, score })
  }
  scored.sort((a, b) => b.score - a.score || (a.card.ready === b.card.ready ? 0 : a.card.ready ? -1 : 1))
  const bestReady = scored.find((m) => m.card.ready)?.card ?? null
  const bestComingSoon = scored.find((m) => !m.card.ready)?.card ?? null
  return { allTypes: userTypes, matches: scored.slice(0, 5), bestReady, bestComingSoon }
}
