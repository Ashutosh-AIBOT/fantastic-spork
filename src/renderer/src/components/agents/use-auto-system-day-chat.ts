import { useEffect } from 'react'
import { extractPlan } from '../../lib/planner/day-plan'
import { convKey, getConv, newConvId, saveConv, sysDayId } from '../../lib/chats/conversations'

/** Creates this card's first System-mode chat of the day from its ready plan, and seeds that day's Goals-mode task list, once per day. */
export function useAutoSystemDayChat(scope: string, cardId: string): void {
  useEffect(() => {
    const check = async (): Promise<void> => {
      const id = sysDayId()
      const k = convKey(scope, id)
      if (getConv(k, id)) return
      const r = await window.api?.collections?.systemModeCardPlanGet?.(cardId)
      if (!r?.ok || !r.value) return
      const { text, tasks } = extractPlan(r.value.summary)
      saveConv(k, id, [{ id: 1, mine: false, text, ai: 'hermes', job: { mode: 'system', status: 'done' } }], Date.now(), 'system')
      if (tasks.length) {
        const goalsId = newConvId()
        saveConv(k, goalsId, [{ id: 1, mine: false, text, ai: 'hermes', job: { mode: 'goals', status: 'done', plan: tasks } }], Date.now(), 'goals')
      }
    }
    void check()
    const unsub = window.api?.collections?.onSystemModeCardPlansReady?.((ev) => { if (ev.cardIds.includes(cardId)) void check() })
    return () => unsub?.()
  }, [scope, cardId])
}
