import type { CardLevelId } from '../../shared/card-levels'
import { maskSecrets } from '../../shared/secrets'
import { cardActivity } from './index'
import type { CardActivityStore } from './store'

export interface AgentChatLogInput {
  cardId: string
  level: CardLevelId | 'app'
  question: string
  answer: string
  parentCard?: { cardId: string; level: CardLevelId | 'app'; label?: string }
}

/** Logs an agent question/answer event on the card (and on both cards when asked by a parent card). */
export function logAgentChatActivity(input: AgentChatLogInput, targetStore: CardActivityStore | null = cardActivity()): void {
  const store = targetStore
  if (!store || !input.cardId) return
  const t = Date.now()
  const baseDetail = maskSecrets(`Q: ${input.question} | A: ${input.answer}`)
  if (input.parentCard && input.parentCard.cardId !== input.cardId) {
    const fromLabel = input.parentCard.label || input.parentCard.cardId
    store.append([
      {
        t,
        kind: 'agent',
        cardId: input.parentCard.cardId,
        level: input.parentCard.level,
        detail: maskSecrets(`-> ${input.cardId}: ${baseDetail}`).slice(0, 500)
      },
      {
        t,
        kind: 'agent',
        cardId: input.cardId,
        level: input.level,
        detail: maskSecrets(`from ${fromLabel}: ${baseDetail}`).slice(0, 500)
      }
    ])
    return
  }
  store.append([{ t, kind: 'agent', cardId: input.cardId, level: input.level, detail: baseDetail.slice(0, 500) }])
}
