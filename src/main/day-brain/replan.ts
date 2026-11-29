import type { PlanTask } from '../../shared/day-plan'

/** When the day is looked at again. */
export const REVIEW_TIMES = ['12:00', '15:00', '18:00'] as const
/** A re-plan the agent wrote for the owner to accept. Never applied by itself. */
export interface Proposal { date: string; createdAt: string; engine: string; reason: string; text: string; tasks: PlanTask[] }

/** Why the plan should be looked at again, or null when nothing important changed. */
export function replanReason(o: { missed: number; critical: number }): string | null {
  const why: string[] = []
  if (o.critical > 0) why.push(`${o.critical} critical item${o.critical === 1 ? '' : 's'} arrived on the desk since the plan`)
  if (o.missed >= 2) why.push(`${o.missed} tasks missed`)
  return why.length ? why.join(' and ') : null
}

export const replanPrompt = (plan: string, reason: string, open: string[]): string =>
  `${plan}\n\nRE-PLAN: the morning plan needs another look because ${reason}. Tasks still open: ${open.length ? open.join('; ') : 'none'}. Propose a corrected plan for the rest of today only, in the same format. This is a proposal: the owner decides.`
