import type { PortalIntent, PortalPermission } from './types'

/** What an agent or the screen may do on a portal, and the permission each intent needs. Matches `permissions` in each portal's suite.json. */
export const PORTAL_INTENT_PERMISSION: Record<PortalIntent, PortalPermission> = { search_jobs: 'search-jobs', read_job: 'read-jobs', apply_job: 'apply-jobs' }

export const isPortalIntent = (v: string): v is PortalIntent => v in PORTAL_INTENT_PERMISSION

export type Grants = Partial<Record<PortalPermission, boolean>>

/** Searching and reading are on by default; applying is always off until the person switches it on for that portal. */
export const DEFAULT_GRANTS: Grants = { 'search-jobs': true, 'read-jobs': true, 'apply-jobs': false }

/** The refusal text for an intent the portal's grants do not allow, or null when it may go ahead. */
export function refusalFor(grants: Grants, intent: PortalIntent, portalName: string): string | null {
  const need = PORTAL_INTENT_PERMISSION[intent]
  return grants[need] === true ? null : `${portalName}: ${need.replace('-', ' ')} is off. Turn it on in the ${portalName} control page.`
}

/** May one more application be prepared today? The permission, the daily cap and the count so far decide. */
export function applyGuard(input: { grants: Grants; cap: number; appliedToday: number; portalName: string }): { ok: true } | { ok: false; reason: string } {
  const refusal = refusalFor(input.grants, 'apply_job', input.portalName)
  if (refusal) return { ok: false, reason: refusal }
  if (input.cap <= 0) return { ok: false, reason: `${input.portalName}: the daily limit is 0, so nothing can be applied to.` }
  if (input.appliedToday >= input.cap) return { ok: false, reason: `${input.portalName}: the daily limit of ${input.cap} applications is reached. Try again tomorrow.` }
  return { ok: true }
}
