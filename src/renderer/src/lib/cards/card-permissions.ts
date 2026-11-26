import type { PendingApproval } from '../../../../shared/card-control'
import type { CardContext } from '../activity/capture'

/** `vp-person-ashutosh` → the Profile Home card id `vp-ashutosh-card-profilehome`. */
export const profileHomeOfPerson = (personId: string): string => `vp-${personId.replace(/^vp-person-/, '')}-card-profilehome`

/**
 * Which card a request in the approval queue belongs to, and who may see it (P13 Permissions):
 * the card it acts on (the card named in its arguments — a project card or the card an agent session asked from —
 * else the person's Profile Home), that person's
 * Identity card, and The Void. Other cards cannot place it in their scope, so they never show it.
 */
export function approvalBelongsTo(ctx: Pick<CardContext, 'cardId' | 'level'>, a: Pick<PendingApproval, 'personId' | 'args'>): boolean {
  if (ctx.level === 'L1') return true
  const named = typeof a.args?.cardId === 'string' ? a.args.cardId : typeof a.args?.projectId === 'string' ? a.args.projectId : null
  if (named === ctx.cardId) return true
  if (ctx.level === 'L12') return false
  if (ctx.level === 'L11') return ctx.cardId === profileHomeOfPerson(a.personId)
  if (ctx.level === 'L8') return ctx.cardId === `L8:${a.personId}`
  return false
}
