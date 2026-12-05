import { join } from 'node:path'
import type { EveningCardTarget } from '../mirror'
import { log } from '../logging'
import { MyGoalsStore } from '../people/my-goals-store'
import { CARD_TYPES } from '../../shared/card-types'
import { extractPlan } from '../../shared/day-plan'
import { localDateIso } from '../../shared/system-mode'
import { ensureMidnightDailyPlan } from './midnight-planner'

export interface DailyCardPlannerDeps {
  userData: string
  listCards: () => EveningCardTarget[]
  observerSummary: string
  askAgent: (cardId: string, level: string, prompt: string) => Promise<string>
  now?: () => Date
}

/**
 * Resolves this card's own scope text for the plan prompt. `EveningCardTarget` carries no card-type field today,
 * so this only matches when a card id's prefix maps confidently to a known CARD_TYPES folder; otherwise it falls
 * back to a generic scope line rather than guessing. Richer per-type mapping can improve this later.
 */
function scopeOf(card: EveningCardTarget): string {
  const match = CARD_TYPES.find((t) => card.cardId.startsWith(t.id) || card.cardId.startsWith(t.folder))
  return match?.description ?? 'General card.'
}

/** Asks the agent to think like a human planning tomorrow: what this card (a person's work, run like a company) did, the smallest next useful step, and whether anything shared or already known is actually worth a closer look or a real opportunity — never invented. */
function buildCardPlanPrompt(scopeContext: string): string {
  return [
    scopeContext,
    'Answer, in order:',
    '1. Given this scope and this card\'s own goals, what did this card likely do yesterday?',
    '2. What is the smallest next useful thing to do today — not a wishlist, the minimum that moves it forward?',
    '3. Is anything in the shared scan or this card\'s own recent knowledge actually relevant to its goals and worth a closer look, even though nobody asked?',
    '4. Only if this card\'s scope is about building something income-generating: is there a real gap or opportunity here worth turning into an idea? Never invent one if there genuinely isn\'t.',
    'End with ONE fenced ```json block: [{"title":"...","minutes":30,"priority":1}] (priority 1 = most important, minutes 5 to 480, at most 8 tasks). Nothing after the block.'
  ].join('\n')
}

/** Plans today for every non-owner card, from the one shared Observer scan plus that card's own scope — no card scans the laptop itself. */
export class DailyCardPlanner {
  private readonly store: MyGoalsStore

  constructor(private readonly deps: DailyCardPlannerDeps) {
    this.store = new MyGoalsStore(join(deps.userData, 'card-goals.json'))
  }

  async runForAllCards(): Promise<string[]> {
    const today = localDateIso(this.deps.now?.() ?? new Date())
    const planned: string[] = []
    for (const card of this.deps.listCards().filter((c) => !c.isOwnerCard)) {
      const existing = (await this.store.get(card.cardId)).resultsByDate?.[today]
      if (existing && (existing.notes.length > 0 || existing.actualDonePoints.length > 0)) continue
      const scopeContext = `Scope: ${scopeOf(card)}\nShared laptop scan: ${this.deps.observerSummary}`
      let agentReply = ''
      try {
        agentReply = await this.deps.askAgent(card.cardId, card.level, buildCardPlanPrompt(scopeContext))
      } catch (e) {
        agentReply = ''
        log.error(`daily-card-planner: askAgent failed for ${card.cardId}`, { error: e instanceof Error ? e.message : String(e) })
      }
      const ok = await ensureMidnightDailyPlan({
        personId: card.cardId,
        today,
        getGoals: this.store.get.bind(this.store),
        saveDayResult: this.store.upsertDayResult.bind(this.store),
        scopeContext,
        generatePlan: async () => {
          const { text, tasks } = extractPlan(agentReply)
          return tasks.length ? { summary: text, tasks: tasks.map((t) => t.title) } : null
        }
      })
      if (ok) planned.push(card.cardId)
    }
    return planned
  }
}
