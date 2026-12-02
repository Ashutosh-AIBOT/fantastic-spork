import type { ToolContext } from '../card-control/types'

const sanitizePart = (raw: string | undefined, fallback: string): string => {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return cleaned || fallback
}

/**
 * Derives the MemPalace wing strictly from `ToolContext` (never from tool arguments).
 * Format: `<personId>:<cardId>` for card sessions, or `<personId>:home` for Profile Home / person sessions.
 */
export function deriveWing(ctx: Pick<ToolContext, 'personId' | 'card'>): string {
  const person = sanitizePart(ctx.personId, 'default')
  const card = ctx.card?.id ? sanitizePart(ctx.card.id, 'card') : 'home'
  return `${person}:${card}`
}

/** Sanitizes an optional room name within a wing (defaults to `general`). */
export function deriveRoom(room?: string): string {
  return sanitizePart(room, 'general')
}

/** Ensures a requested wing matches the caller's `ToolContext`-derived wing. */
export function assertWingAccess(wing: string, ctx: Pick<ToolContext, 'personId' | 'card'>): string {
  const expected = deriveWing(ctx)
  if (wing !== expected) {
    throw new Error(`mempalace_scope_violation: wing "${wing}" is not accessible to "${expected}"`)
  }
  return expected
}
