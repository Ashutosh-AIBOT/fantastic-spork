import { applySchedule, planSchedule, scheduleReply } from '../schedule-action'
import { refuse, wrapCardReply } from './reply'
import type { ActionRunner } from './types'

/** Change how often every enabled source of the card is polled, and say exactly what changed. */
export const setSchedule: ActionRunner = async (action, ctx) => {
  const { project } = ctx
  const plan = planSchedule(action.intervalMinutes)
  if (!plan.ok) return refuse(action, plan.message)
  const enabled = action.enabled !== false
  if (!ctx.monitorStore?.upsertProject) return refuse(action, 'I could not save the schedule here (no store is available). Nothing was changed.')
  try {
    const changes = applySchedule(project, plan.interval, enabled)
    if (changes.length === 0) return refuse(action, 'This card has no enabled source to schedule. Enable a source first. Nothing was changed.')
    await ctx.monitorStore.upsertProject({ project })
    return wrapCardReply({
      handled: true, action, ok: true, cardType: 'schedule_set',
      cardData: { intervalMinutes: plan.interval, enabled, sources: changes },
      replyMarkdown: scheduleReply(changes, plan.interval, enabled)
    })
  } catch (err) {
    return refuse(action, `Failed to update schedule: ${err instanceof Error ? err.message : String(err)}`)
  }
}
